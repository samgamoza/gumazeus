"""Self-serve onboarding: a business owner asks for a website.

Outreach only reaches businesses discovery found. This is the way in for everyone else, and it reuses the private
claim link flow rather than inventing a second sign-up:

1. the owner gives the business name, type, town and their own contact details;
2. we create the business (source `manual`, `source_ref="self_request"`), generate the draft with the normal factory,
   and issue a private claim link (`/start/<token>`);
3. the link goes to the email the owner gave, so opening it proves they control that address. The address is the
   business email on record, which is what lets the owner's claim go through without manual review.

A request for a business we already have creates nothing: the owner gets an email pointing at the existing claim
path instead. The HTTP response is identical either way, so the form can't be used to probe which businesses exist.
"""

from __future__ import annotations

import logging

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import Settings
from app.domains.audit.actions import AuditAction
from app.domains.business_discovery import normalization as norm
from app.domains.business_discovery.enums import DiscoverySource
from app.domains.business_profile.enums import ProfileSource
from app.domains.website_factory.enums import WebsiteStatus
from app.models import Business
from app.repositories.repositories import WebsiteRepository
from app.schemas.business import BusinessCreate
from app.schemas.site_request import SiteRequest
from app.services.business_service import BusinessService
from app.services.claim_link_service import ClaimLinkService
from app.services.notifications import EmailMessage
from app.services.providers import providers
from app.services.support import Actor, audit

logger = logging.getLogger("gumazeus.site_requests")
SOURCE_REF = "self_request"
ACCEPTED = ("Thanks! Check your email: we'll send you a private link to your new website within a few minutes. "
            "If it isn't there, look in your spam folder.")


class SiteRequestService:
    def __init__(self, db: Session, settings: Settings) -> None:
        self.db = db
        self.settings = settings
        self.websites = WebsiteRepository(db)

    def request(self, data: SiteRequest, actor: Actor) -> str:
        email = data.owner_email.lower()
        existing = self._existing(data.business_name, data.city)
        if existing is not None:
            self._email_existing(existing, data.owner_name, email)
            return ACCEPTED

        from app.workflows.website_generation import WebsiteGenerationWorkflow  # local: heavy import

        business = BusinessService(self.db, self.settings).create(
            BusinessCreate(name=data.business_name, industry=data.industry, city=data.city, province=data.province,
                           phone=data.owner_phone, email=email, source=DiscoverySource.MANUAL,
                           source_ref=SOURCE_REF),
            actor, commit=False,
        )
        workflow = WebsiteGenerationWorkflow(self.db, self.settings)
        if data.services:
            profile = workflow.profiles.ensure(business)
            profile.services = data.services[:12]
            profile.source = ProfileSource.MANUAL  # owner-supplied: never re-profiled over
        website = workflow.run(business)
        if website.status is not WebsiteStatus.BLUEPRINT_READY:
            # The quality gate held the draft: keep the business for an operator, and tell the owner the truth.
            logger.warning("self-requested draft held by the quality gate", extra={"business_id": str(business.id)})
            audit(self.db, actor, AuditAction.BUSINESS_CREATED, "business", business.id, {"via": SOURCE_REF})
            self.db.commit()
            self._email_held(business, data.owner_name, email)
            return ACCEPTED

        links = ClaimLinkService(self.db, self.settings)
        _, token = links.issue(website)
        audit(self.db, actor, AuditAction.BUSINESS_CREATED, "business", business.id, {"via": SOURCE_REF})
        self.db.commit()
        self._email_link(business, data.owner_name, email, links.start_url(token))
        return ACCEPTED

    # --- Lookup -----------------------------------------------------------------------------------
    def _existing(self, name: str, city: str) -> Business | None:
        """Same canonical name in the same town, whatever phone either record has."""
        key = norm.build_dedupe_key(norm.clean_text(name), norm.clean_text(city), None)  # "name|city|"
        return self.db.scalar(select(Business).where(Business.dedupe_key.startswith(key, autoescape=True)).limit(1))

    # --- Emails -----------------------------------------------------------------------------------
    def _send(self, to: str, subject: str, text: str) -> None:
        providers.email.send(EmailMessage(to=to, subject=subject, text=text))

    def _email_link(self, business: Business, owner: str, to: str, url: str) -> None:
        days = self.settings.claim_link_ttl_days
        self._send(to, f"Your website is ready, {business.name}", (
            f"Hi {owner},\n\nThanks for asking us to make a website for {business.name}. It's ready for you to see:\n\n"
            f"{url}\n\nThis link is private: only people you share it with can open it. Take a look, fix anything we "
            f"got wrong, and claim it when you're happy. Claiming is free, and your website goes live when you do.\n\n"
            f"The link works for {days} days.\n\nGumazeus"
        ))

    def _email_existing(self, business: Business, owner: str, to: str) -> None:
        website = self.websites.by_business(business.id)
        if website is not None and website.status is WebsiteStatus.PUBLISHED and not website.is_claimed:
            next_step = (f"There's already a Gumazeus website for this business. If it's yours, you can claim it here:"
                         f"\n\n{self.settings.frontend_url.rstrip('/')}/claim/{website.subdomain}")
        elif website is not None and website.is_claimed:
            next_step = ("This business's website has already been claimed. If you think that's a mistake, reply to "
                         "this email and our team will look into it.")
        else:
            next_step = ("We already have this business in our records. Reply to this email and our team will send "
                         "you a private link to its website.")
        self._send(to, f"About your website request for {business.name}",
                   f"Hi {owner},\n\nThanks for asking us to make a website for {business.name}.\n\n{next_step}\n\n"
                   f"If you didn't ask for this, you can ignore this email.\n\nGumazeus")

    def _email_held(self, business: Business, owner: str, to: str) -> None:
        self._send(to, f"We're working on your website, {business.name}",
                   f"Hi {owner},\n\nThanks for asking us to make a website for {business.name}. Our team needs to "
                   f"check a few things before it's ready. We'll email you a private link as soon as it is.\n\n"
                   f"Gumazeus")
