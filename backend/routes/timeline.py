"""
Election timeline data endpoint.
Returns structured data for the 8-stage election timeline.
"""
from flask import Blueprint, jsonify

timeline_bp = Blueprint("timeline", __name__)

# Hardcoded election timeline stages
TIMELINE_STAGES = [
    {
        "id": 1,
        "title": "Voter Registration Opens",
        "dateRange": "120–90 days before Election Day",
        "description": (
            "Eligible citizens can register to vote at their local election office, "
            "online portal, or via mail-in forms. This is your first and most important step."
        ),
        "icon": "📋",
        "status": "completed",
        "details": (
            "You must be a citizen, meet age requirements, and register by the deadline. "
            "Many states offer same-day or automatic registration."
        ),
        "tips": [
            "Check your registration status online",
            "Update your address if you've moved",
            "Register early to avoid deadline rush"
        ]
    },
    {
        "id": 2,
        "title": "Candidate Nomination Period",
        "dateRange": "90–60 days before Election Day",
        "description": (
            "Political parties hold primaries or caucuses to select their official candidates. "
            "Independent candidates file nomination papers during this window."
        ),
        "icon": "🏛️",
        "status": "completed",
        "details": (
            "Candidates must gather petition signatures, pay filing fees, and meet eligibility "
            "requirements. Party primaries determine who represents each party."
        ),
        "tips": [
            "Research candidates in your party primary",
            "Participate in local caucuses if held",
            "Follow candidate debates and forums"
        ]
    },
    {
        "id": 3,
        "title": "Voter Registration Deadline",
        "dateRange": "30–15 days before Election Day",
        "description": (
            "The final deadline to register to vote. After this date, new registrations "
            "are typically not accepted for the upcoming election."
        ),
        "icon": "⏰",
        "status": "current",
        "details": (
            "Deadlines vary by state — some allow same-day registration, others require "
            "registration weeks in advance. Check your state's specific rules."
        ),
        "tips": [
            "Verify your registration is confirmed",
            "Check your polling place assignment",
            "Update registration if name/address changed"
        ]
    },
    {
        "id": 4,
        "title": "Early Voting & Absentee Ballots",
        "dateRange": "15–1 days before Election Day",
        "description": (
            "Many jurisdictions allow voting before Election Day at designated early "
            "voting centers. Absentee ballots can be requested and returned by mail."
        ),
        "icon": "📬",
        "status": "upcoming",
        "details": (
            "Early voting reduces Election Day congestion. Mail-in ballots must be "
            "requested by a specific deadline and returned before polls close."
        ),
        "tips": [
            "Request absentee ballot early",
            "Return mail ballot well before deadline",
            "Locate your nearest early voting center"
        ]
    },
    {
        "id": 5,
        "title": "Election Day",
        "dateRange": "The official Election Day",
        "description": (
            "Polls are open for registered voters to cast their ballots in person. "
            "Bring valid ID and know your polling location before you go."
        ),
        "icon": "🗳️",
        "status": "upcoming",
        "details": (
            "Polls are typically open 6am–8pm. If you're in line when polls close, "
            "you have the right to vote. Provisional ballots are available if needed."
        ),
        "tips": [
            "Bring required photo ID",
            "Arrive early to avoid long lines",
            "Know your candidates before arriving"
        ]
    },
    {
        "id": 6,
        "title": "Vote Counting & Verification",
        "dateRange": "Election night through several days after",
        "description": (
            "Election officials count all ballots including in-person, early, and absentee votes. "
            "Results are verified and audited for accuracy."
        ),
        "icon": "🔢",
        "status": "upcoming",
        "details": (
            "Counting takes time — especially mail-in ballots. Unofficial results are "
            "reported on election night; final certified results come later."
        ),
        "tips": [
            "Be patient — results take time",
            "Follow official election authority sources",
            "Understand that early results may change"
        ]
    },
    {
        "id": 7,
        "title": "Results Certification",
        "dateRange": "2–6 weeks after Election Day",
        "description": (
            "State and local officials formally certify the election results after "
            "all audits, recounts (if any), and legal challenges are resolved."
        ),
        "icon": "✅",
        "status": "upcoming",
        "details": (
            "Certification is the official legal recognition of the winner. "
            "Recounts may be triggered automatically or by candidate request."
        ),
        "tips": [
            "Follow official certification announcements",
            "Understand recount processes if applicable",
            "Results are final upon certification"
        ]
    },
    {
        "id": 8,
        "title": "New Term Begins",
        "dateRange": "January following the election",
        "description": (
            "Elected officials are sworn into office and begin their term. "
            "This marks the peaceful transfer of power central to democracy."
        ),
        "icon": "🎉",
        "status": "upcoming",
        "details": (
            "Inauguration ceremonies mark the official start of new terms. "
            "Citizens can hold their elected officials accountable from day one."
        ),
        "tips": [
            "Watch the inauguration ceremony",
            "Contact your new representatives",
            "Stay engaged between elections"
        ]
    }
]


@timeline_bp.route("/timeline", methods=["GET"])
def get_timeline():
    """Return the election timeline stages."""
    return jsonify({"stages": TIMELINE_STAGES, "total": len(TIMELINE_STAGES)})
