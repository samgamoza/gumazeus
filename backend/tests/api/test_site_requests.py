"""Self-serve onboarding: an owner asks for a website and gets a private claim link by email."""

from __future__ import annotations

import re

from sqlalchemy import func, select

from app.domains.website_factory.enums import WebsiteStatus
from app.models import Business, Website
from app.services.providers import providers

REQUESTS = "/api/v1/public/site-requests"
START = "/api/v1/public/start"
OWNER_EMAIL = "nena.cruz@gmail.com"


def request_body(**overrides) -> dict:
    return {"business_name": "Aling Nena's Bakery", "industry": "restaurant", "city": "Marikina",
            "province": "Metro Manila", "owner_name": "Nena Cruz", "owner_email": OWNER_EMAIL,
            "owner_phone": "0917 555 0300", "services": ["Pandesal", "Ensaymada", "Custom cakes"], **overrides}


def emailed_start_token() -> str:
    match = re.search(r"/start/([\w-]+)", providers.email.outbox[-1].text)
    assert match, providers.email.outbox[-1].text
    return match.group(1)


def test_a_request_builds_a_private_draft_and_emails_its_link(client, db):
    response = client.post(REQUESTS, json=request_body())
    assert response.status_code == 202, response.text
    assert "Check your email" in response.json()["message"]

    sent = providers.email.outbox[-1]
    assert sent.to == OWNER_EMAIL and sent.subject == "Your website is ready, Aling Nena's Bakery"
    business = db.scalar(select(Business).where(Business.name == "Aling Nena's Bakery"))
    assert business.source.value == "manual" and business.source_ref == "self_request"
    assert business.email == OWNER_EMAIL  # the address the link went to is the one on record
    website = db.scalar(select(Website).where(Website.business_id == business.id))
    assert website.status is WebsiteStatus.BLUEPRINT_READY  # private draft: nothing is public yet

    opened = client.get(f"{START}/{emailed_start_token()}").json()
    assert opened["status"] == "ready" and opened["business_name"] == "Aling Nena's Bakery"
    assert opened["details"]["services"] == ["Pandesal", "Ensaymada", "Custom cakes"]


def test_the_owner_claims_their_requested_site_and_it_goes_live(client, db):
    client.post(REQUESTS, json=request_body())
    token = emailed_start_token()
    started = client.post(f"{START}/{token}/claim", json={"claimant_name": "Nena Cruz", "claimant_email": OWNER_EMAIL})
    assert started.status_code == 201, started.text
    verify = re.search(r"token=([\w-]+)", providers.email.outbox[-1].text).group(1)
    verified = client.post("/api/v1/claims/verify", json={"token": verify, "password": "OwnerPass!2026"})
    assert verified.status_code == 200 and verified.json()["tokens"], verified.text

    db.expire_all()
    website = db.scalar(select(Website))
    assert website.status is WebsiteStatus.PUBLISHED and website.is_claimed


def test_a_known_business_is_not_duplicated_and_the_answer_does_not_reveal_it(client, db):
    first = client.post(REQUESTS, json=request_body())
    again = client.post(REQUESTS, json=request_body(owner_email="someone.else@example.com", owner_phone=None,
                                                    business_name="ALING NENA'S  BAKERY"))
    assert again.status_code == 202 and again.json() == first.json()  # same answer either way
    assert db.scalar(select(func.count()).select_from(Business)) == 1
    sent = providers.email.outbox[-1]
    assert sent.to == "someone.else@example.com" and sent.subject.startswith("About your website request")
    assert "/start/" not in sent.text  # never hand another person the private draft


def test_bad_requests_are_refused_without_creating_anything(client, db):
    assert client.post(REQUESTS, json=request_body(industry="casino")).status_code == 422
    assert client.post(REQUESTS, json=request_body(owner_email="not-an-email")).status_code == 422
    assert client.post(REQUESTS, json=request_body(website="http://spam.example")).status_code >= 400  # honeypot
    assert db.scalar(select(func.count()).select_from(Business)) == 0
    assert providers.email.outbox == []


def test_requests_are_rate_limited_per_email(client):
    for n in range(3):
        ok = client.post(REQUESTS, json=request_body(business_name=f"Shop Number {n}"))
        assert ok.status_code == 202, ok.text
    limited = client.post(REQUESTS, json=request_body(business_name="Shop Number 9"))
    assert limited.status_code == 429


def test_the_new_owners_dashboard_has_a_zero_filled_daily_visits_series(client, db):
    client.post(REQUESTS, json=request_body())
    token = emailed_start_token()
    client.post(f"{START}/{token}/claim", json={"claimant_name": "Nena Cruz", "claimant_email": OWNER_EMAIL})
    verify = re.search(r"token=([\w-]+)", providers.email.outbox[-1].text).group(1)
    tokens = client.post("/api/v1/claims/verify", json={"token": verify, "password": "OwnerPass!2026"}).json()
    headers = {"Authorization": f"Bearer {tokens['tokens']['access_token']}"}
    subdomain = db.scalar(select(Website.subdomain))
    for _ in range(2):
        beacon = client.post(f"/api/v1/public/sites/{subdomain}/events", content='{"event_type": "page_view"}')
        assert beacon.status_code == 204, beacon.text

    stats = client.get("/api/v1/customer/dashboard", headers=headers).json()["stats"]
    daily = stats["page_views_daily"]
    assert len(daily) == 30 and daily == sorted(daily, key=lambda d: d["day"])
    assert daily[-1]["count"] == 2 and sum(d["count"] for d in daily) == stats["page_views_30d"] == 2
