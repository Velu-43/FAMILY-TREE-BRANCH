"""Safe local development seeder for a realistic 3-generation Indian family."""

from datetime import timedelta

from django.conf import settings
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction
from django.utils import timezone

from apps.accounts.models import ConsentRecord, User
from apps.ai_assist.views import scan_family_duplicates
from apps.content.models import FamilyEvent, FamilyStory
from apps.families.models import Family, FamilyBranch, FamilyMembership
from apps.members.models import Member, MemberName, Place
from apps.notifications.models import Notification
from apps.relationships.models import Relationship
from apps.roles.models import Role
from apps.roles.seed import ensure_default_roles


class Command(BaseCommand):
    help = "Seed a realistic multi-generational Indian family for local development & testing."

    def add_arguments(self, parser):
        parser.add_argument(
            "--allow-non-debug",
            action="store_true",
            help="Explicitly allow running when DEBUG=False (use with caution).",
        )

    @transaction.atomic
    def handle(self, *args, **options):
        if not settings.DEBUG and not options["allow_non_debug"]:
            raise CommandError("Refusing to seed demo data when DEBUG=False.")

        ensure_default_roles()

        owner_email = "demo.admin@ftb.local"
        owner, created = User.objects.get_or_create(
            email=owner_email,
            defaults={
                "full_name": "R. Karthik",
                "preferred_locale": "en",
                "is_verified": True,
            },
        )
        if created:
            owner.set_password("DemoFamily!2026")
            owner.save()
            ConsentRecord.objects.create(
                user=owner, purpose_code="privacy_notice_v1", granted=True, policy_version="1.0"
            )

        if Family.objects.filter(slug="ramanathan-madurai-demo").exists():
            self.stdout.write(self.style.WARNING("Demo family already seeded. Skipping."))
            return

        madurai, _ = Place.objects.get_or_create(
            name="Madurai",
            defaults={"local_name": "மதுரை", "place_type": "DISTRICT", "country_code": "IN"},
        )
        chennai, _ = Place.objects.get_or_create(
            name="Chennai",
            defaults={"local_name": "சென்னை", "place_type": "DISTRICT", "country_code": "IN"},
        )

        family = Family.objects.create(
            name="Ramanathan Ancestral Family",
            slug="ramanathan-madurai-demo",
            origin_region="Madurai, Tamil Nadu",
            description="Three-generation demo family illustrating Indian naming, Tamil scripts, and privacy defaults.",
            visibility=Family.Visibility.PUBLIC_DECEASED,
            owner_user=owner,
        )
        branch_mdu = FamilyBranch.objects.create(
            family=family, name="Madurai Branch", color_token="emerald"
        )
        branch_chn = FamilyBranch.objects.create(
            family=family, name="Chennai Branch", color_token="amber"
        )

        owner_role = Role.objects.get(code="FAMILY_OWNER")

        def add_mem(branch, user=None, role=None, alt_ta=None, **kwargs):
            m = Member.objects.create(**kwargs)
            FamilyMembership.objects.create(
                family=family, branch=branch, member=m, user=user, role=role, status="ACTIVE"
            )
            if alt_ta:
                MemberName.objects.create(
                    member=m,
                    lang_code="ta",
                    script_code="Taml",
                    name_type="NATIVE_SCRIPT",
                    full_name=alt_ta,
                )
            return m

        gp = add_mem(
            branch_mdu,
            alt_ta="சுப்ரமணியன்",
            display_name="S. Subramanian",
            given_name="Subramanian",
            initials="S.",
            gender="MALE",
            is_living=False,
            is_minor=False,
            birth_year=1918,
            death_year=1994,
            birth_date_precision="YEAR",
            calendar_note="Rohini Nakshatra",
            native_place=madurai,
            occupation="School Headmaster",
            biography="Founded the ancestral library near West Masi Street in Madurai.",
            default_visibility=Member.Visibility.PUBLIC,
        )
        gm = add_mem(
            branch_mdu,
            alt_ta="மீனாட்சி அம்மாள்",
            display_name="Meenakshi Ammal",
            given_name="Meenakshi",
            gender="FEMALE",
            is_living=False,
            is_minor=False,
            birth_year=1924,
            death_year=2002,
            native_place=madurai,
            biography="Known across the family for her folk songs and handwritten recipe notebooks.",
            default_visibility=Member.Visibility.PUBLIC,
        )
        father = add_mem(
            branch_chn,
            alt_ta="எஸ். ராமநாதன்",
            display_name="S. Ramanathan",
            given_name="Ramanathan",
            initials="S.",
            gender="MALE",
            is_living=True,
            birth_year=1956,
            native_place=chennai,
            occupation="Retired Civil Engineer",
            default_visibility=Member.Visibility.FAMILY_ONLY,
        )
        mother = add_mem(
            branch_chn,
            alt_ta="லட்சுமி ராமநாதன்",
            display_name="Lakshmi Ramanathan",
            given_name="Lakshmi",
            gender="FEMALE",
            is_living=True,
            birth_year=1960,
            native_place=madurai,
            default_visibility=Member.Visibility.FAMILY_ONLY,
        )
        aunt = add_mem(
            branch_mdu,
            display_name="S. Padma",
            given_name="Padma",
            initials="S.",
            gender="FEMALE",
            is_living=True,
            birth_year=1962,
            native_place=madurai,
            default_visibility=Member.Visibility.FAMILY_ONLY,
        )
        karthik = add_mem(
            branch_chn,
            user=owner,
            role=owner_role,
            alt_ta="ஆர். கார்த்திக்",
            display_name="R. Karthik",
            given_name="Karthik",
            initials="R.",
            gender="MALE",
            is_living=True,
            birth_year=1988,
            native_place=chennai,
            occupation="Software Architect",
            claimed_by_user=owner,
            default_visibility=Member.Visibility.FAMILY_ONLY,
        )
        spouse = add_mem(
            branch_chn,
            display_name="Ananya Karthik",
            given_name="Ananya",
            gender="FEMALE",
            is_living=True,
            birth_year=1990,
            native_place=chennai,
            default_visibility=Member.Visibility.FAMILY_ONLY,
        )
        child = add_mem(
            branch_chn,
            display_name="Aarav K.",
            given_name="Aarav",
            gender="MALE",
            is_living=True,
            is_minor=True,
            birth_year=2018,
            native_place=chennai,
            default_visibility=Member.Visibility.FAMILY_ONLY,
        )
        # Intentional near-duplicate for testing human-approved AI review
        add_mem(
            branch_mdu,
            display_name="Lakshmi Ramanatha",
            given_name="Lakshmi",
            gender="FEMALE",
            is_living=True,
            birth_year=1960,
            native_place=madurai,
            default_visibility=Member.Visibility.FAMILY_ONLY,
        )

        # Relationships
        edges = [
            (gp, gm, "PARTNER_OF"),
            (gp, father, "PARENT_OF"),
            (gm, father, "PARENT_OF"),
            (gp, aunt, "PARENT_OF"),
            (gm, aunt, "PARENT_OF"),
            (father, mother, "PARTNER_OF"),
            (father, karthik, "PARENT_OF"),
            (mother, karthik, "PARENT_OF"),
            (karthik, spouse, "PARTNER_OF"),
            (karthik, child, "PARENT_OF"),
            (spouse, child, "PARENT_OF"),
        ]
        for frm, to, rtype in edges:
            Relationship.objects.create(family=family, from_member=frm, to_member=to, relation_type=rtype)

        FamilyStory.objects.create(
            family=family,
            author_user=owner,
            title="The Madurai Ancestral Home (1948)",
            body_markdown="S. Subramanian and Meenakshi Ammal built the courtyard house where every summer vacation brought cousins together from across Tamil Nadu.",
            lang_code="en",
            era_year=1948,
        )
        FamilyEvent.objects.create(
            family=family,
            created_by_user=owner,
            title="Annual Pongal Family Reunion",
            event_type="REUNION",
            starts_at=timezone.now() + timedelta(days=30),
            venue="Madurai Ancestral Hall",
        )

        suggestions = scan_family_duplicates(family.id)
        Notification.objects.create(
            user=owner,
            family_id=family.id,
            notification_type="AI_SUGGESTION",
            title=f"{len(suggestions)} possible duplicate profile(s) queued for your review",
            payload={"family_id": str(family.id)},
        )

        self.stdout.write(
            self.style.SUCCESS(
                f"Seeded demo family '{family.name}' (id={family.id}). "
                f"Dev login: {owner_email} / DemoFamily!2026"
            )
        )
