import { DateTime } from "luxon";
import { hashPassword } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { generateStatusToken } from "@/lib/dispatch/customer-link";

export const DEMO_OWNER_EMAIL = "owner@demo.dispatchly.app";
export const DEMO_OWNER_PASSWORD = "demo-dispatch-login";
export const DEMO_COMPANY_SLUG = "alder-creek-mechanical";

function clampToDay(dt: DateTime, dayStart: DateTime, dayEnd: DateTime): DateTime {
  if (dt < dayStart) return dayStart;
  const latest = dayEnd.minus({ minutes: 1 });
  if (dt > latest) return latest;
  return dt;
}

export async function seedDemoCompany(options: { reset?: boolean } = {}) {
  const existing = await prisma.company.findUnique({
    where: { slug: DEMO_COMPANY_SLUG },
    include: { owner: true },
  });

  if (existing && !options.reset) {
    return existing;
  }

  if (existing && options.reset) {
    await prisma.user.delete({ where: { id: existing.ownerId } });
  }

  const existingOwner = await prisma.user.findUnique({
    where: { email: DEMO_OWNER_EMAIL },
  });
  if (existingOwner) {
    await prisma.user.delete({ where: { id: existingOwner.id } });
  }

  const passwordHash = await hashPassword(DEMO_OWNER_PASSWORD);
  const timezone = "America/Los_Angeles";
  const nowDt = DateTime.fromJSDate(new Date(), { zone: timezone });
  const dayStart = nowDt.startOf("day");
  const dayEnd = dayStart.plus({ days: 1 });

  // Shift relative windows when running late at night so seeded jobs stay inside today.
  const minutesSinceMidnight = nowDt.diff(dayStart, "minutes").minutes;
  const earlyDayScale = minutesSinceMidnight < 180;

  const shiftFromNow = (minutes: number): Date => {
    const raw = earlyDayScale && minutes < 0
      ? nowDt.plus({ minutes: Math.round(minutes * 0.45) })
      : nowDt.plus({ minutes });
    return clampToDay(raw, dayStart.plus({ minutes: 2 }), dayEnd).toUTC().toJSDate();
  };

  const company = await prisma.user.create({
    data: {
      email: DEMO_OWNER_EMAIL,
      name: "Ray Castellano",
      passwordHash,
      role: "OWNER",
      company: {
        create: {
          name: "Alder Creek Plumbing & HVAC",
          slug: DEMO_COMPANY_SLUG,
          trade: "Plumbing & HVAC",
          phone: "(503) 555-0148",
          address: "1420 SE Stark St, Portland, OR 97214",
          timezone,
          isDemo: true,
        },
      },
    },
    include: { company: true },
  });

  const companyRecord = company.company!;
  const companyId = companyRecord.id;

  const techData = [
    {
      name: "Marco Bellini",
      specialty: "Master Plumber",
      phone: "(503) 555-0112",
      vanNumber: "Van 04",
    },
    {
      name: "Tanya Okafor",
      specialty: "HVAC Lead",
      phone: "(503) 555-0119",
      vanNumber: "Van 07",
    },
    {
      name: "Greg Halvorsen",
      specialty: "Drain & Service Tech",
      phone: "(503) 555-0124",
      vanNumber: "Van 11",
    },
    {
      name: "Nadia Benali",
      specialty: "Boiler & Hydronics",
      phone: "(503) 555-0131",
      vanNumber: "Van 15",
    },
  ];

  const technicians = await Promise.all(
    techData.map((tech) =>
      prisma.technician.create({
        data: { companyId, ...tech },
      })
    )
  );
  const [marco, tanya, greg, nadia] = technicians;

  const customerData = [
    {
      name: "Cedar Street Bakery",
      contactName: "Paula Meyer",
      phone: "(503) 555-0161",
      email: "paula@cedarstreetbakery.example",
      serviceAddress: "2814 NE Cedar St, Portland, OR 97212",
      accessNotes: "Use alley loading door before 7am.",
    },
    {
      name: "Kevin & Priya Nair",
      contactName: "Priya Nair",
      phone: "(503) 555-0164",
      email: "nair.home@harborpost.com",
      serviceAddress: "419 N Fremont St, Portland, OR 97227",
      accessNotes: "Side gate latch sticks; lift firmly to open.",
    },
    {
      name: "Laurelhurst Dental",
      contactName: "Dr. Owen Cho",
      phone: "(503) 555-0168",
      email: "office@laurelhurstdental.example",
      serviceAddress: "3302 SE Cesar Chavez Blvd, Portland, OR 97202",
      accessNotes: "Utility closet is behind the reception desk.",
    },
    {
      name: "Miriam Goldstein",
      contactName: "Miriam Goldstein",
      phone: "(503) 555-0172",
      email: "miriam.g@harborpost.com",
      serviceAddress: "1840 SW Patton Rd, Portland, OR 97201",
      accessNotes: "Ring doorbell twice; basement entry is on the left.",
    },
    {
      name: "Fremont Auto Repair",
      contactName: "Victor Alvarez",
      phone: "(503) 555-0177",
      email: "service@fremontauto.example",
      serviceAddress: "5120 NE Lombard St, Portland, OR 97218",
      accessNotes: "Bay 3 overhead door stays unlocked during shop hours.",
    },
    {
      name: "Benny & Carla Watts",
      contactName: "Benny Watts",
      phone: "(503) 555-0183",
      email: "bwatts@harborpost.com",
      serviceAddress: "905 SE 39th Ave, Portland, OR 97214",
      accessNotes: "Key in lockbox 4421 on front porch rail.",
    },
    {
      name: "Willamette Roasters",
      contactName: "Sonia Lin",
      phone: "(503) 555-0189",
      email: "sonia@willametterosters.example",
      serviceAddress: "712 NW Flanders St, Portland, OR 97209",
      accessNotes: "Check in with the shift lead at the espresso bar.",
    },
    {
      name: "Trevor & Amy Brooks",
      contactName: "Amy Brooks",
      phone: "(503) 555-0194",
      email: "abrooks@harborpost.com",
      serviceAddress: "6118 SE Foster Rd, Portland, OR 97206",
      accessNotes: "Park in gravel strip beside the detached garage.",
    },
  ];

  const customers = await Promise.all(
    customerData.map((cust) =>
      prisma.customer.create({
        data: { companyId, ...cust },
      })
    )
  );
  const [cedarBakery, nairHome, laurelDental, goldstein, fremontAuto, wattsHome, roasters, brooksHome] =
    customers;

  const jobsSpec = [
    {
      jobNumber: "JOB-101",
      customer: cedarBakery,
      technician: marco,
      title: "Grease trap line hydro-jetting",
      tradeType: "Plumbing",
      priority: "NORMAL",
      status: "COMPLETED",
      summary: "Slow floor drain near dish pit. Clear main branch and test flow.",
      scheduledStartAt: shiftFromNow(-180),
      scheduledEndAt: shiftFromNow(-105),
      enRouteAt: shiftFromNow(-195),
      arrivedAt: shiftFromNow(-175),
      completedAt: shiftFromNow(-121),
      etaWindowStart: shiftFromNow(-180),
      etaWindowEnd: shiftFromNow(-150),
      notes: [
        {
          authorName: "Ray Castellano",
          authorRole: "DISPATCHER",
          body: "Bakery opens at 6am, please finish washdown before morning bake rush.",
        },
        {
          authorName: "Marco Bellini",
          authorRole: "TECHNICIAN",
          body: "Cleared heavy buildup 35 ft down the 3-inch cast iron run. Tested full sink dump, drains clean.",
        },
      ],
    },
    {
      jobNumber: "JOB-102",
      customer: laurelDental,
      technician: tanya,
      title: "Rooftop heat pump seasonal check",
      tradeType: "HVAC",
      priority: "NORMAL",
      status: "COMPLETED",
      summary: "Check static pressure, replace MERV-13 filters, verify defrost cycle.",
      scheduledStartAt: shiftFromNow(-160),
      scheduledEndAt: shiftFromNow(-90),
      enRouteAt: shiftFromNow(-170),
      arrivedAt: shiftFromNow(-152),
      completedAt: shiftFromNow(-104),
      etaWindowStart: shiftFromNow(-160),
      etaWindowEnd: shiftFromNow(-130),
      notes: [
        {
          authorName: "Tanya Okafor",
          authorRole: "TECHNICIAN",
          body: "Filters swapped, coil cleaned, supply delta-T 19F. Ready for winter load.",
        },
      ],
    },
    {
      jobNumber: "JOB-103",
      customer: goldstein,
      technician: greg,
      title: "Main sewer cleanout inspection",
      tradeType: "Plumbing",
      priority: "NORMAL",
      status: "NEEDS_FOLLOW_UP",
      summary: "Backup in basement laundry tub. Snake line and check for root intrusion.",
      scheduledStartAt: shiftFromNow(-120),
      scheduledEndAt: shiftFromNow(-45),
      enRouteAt: shiftFromNow(-130),
      arrivedAt: shiftFromNow(-115),
      completedAt: null,
      etaWindowStart: shiftFromNow(-120),
      etaWindowEnd: shiftFromNow(-90),
      notes: [
        {
          authorName: "Greg Halvorsen",
          authorRole: "TECHNICIAN",
          body: "Opened flow with 3-inch blade, hit root ball around 48 ft. Needs camera scope and 4-inch cutter follow-up.",
        },
      ],
    },
    {
      jobNumber: "JOB-104",
      customer: nairHome,
      technician: marco,
      title: "Tankless water heater descaling & igniter fault",
      tradeType: "Plumbing",
      priority: "URGENT",
      status: "ON_SITE",
      summary: "Code 11 ignition failure reported this morning. Flush heat exchanger and inspect flame rod.",
      scheduledStartAt: shiftFromNow(-35),
      scheduledEndAt: shiftFromNow(45),
      enRouteAt: shiftFromNow(-50),
      arrivedAt: shiftFromNow(-22),
      completedAt: null,
      etaWindowStart: shiftFromNow(-35),
      etaWindowEnd: shiftFromNow(-5),
      notes: [
        {
          authorName: "Ray Castellano",
          authorRole: "DISPATCHER",
          body: "Homeowner has two young kids and no hot water. Keep parts stocked on Van 04.",
        },
      ],
    },
    {
      jobNumber: "JOB-105",
      customer: fremontAuto,
      technician: tanya,
      title: "Bay 2 hanging unit heater no-heat call",
      tradeType: "HVAC",
      priority: "NORMAL",
      status: "EN_ROUTE",
      summary: "Gas unit heater fans run but burner drops out after 10 seconds.",
      scheduledStartAt: shiftFromNow(15),
      scheduledEndAt: shiftFromNow(90),
      enRouteAt: shiftFromNow(-10),
      arrivedAt: null,
      completedAt: null,
      etaWindowStart: shiftFromNow(10),
      etaWindowEnd: shiftFromNow(40),
      notes: [
        {
          authorName: "Ray Castellano",
          authorRole: "DISPATCHER",
          body: "Likely dirty flame sensor or pressure switch hose. Victor is in Bay 3.",
        },
      ],
    },
    {
      jobNumber: "JOB-106",
      customer: roasters,
      technician: nadia,
      title: "Hydronic boiler pressure drop check",
      tradeType: "HVAC",
      priority: "URGENT",
      status: "EN_ROUTE",
      summary: "Loop pressure fell below 8 psi overnight; inspect expansion tank and auto-feed valve.",
      scheduledStartAt: shiftFromNow(-95),
      scheduledEndAt: shiftFromNow(-30),
      enRouteAt: shiftFromNow(-42),
      arrivedAt: null,
      completedAt: null,
      etaWindowStart: shiftFromNow(-20),
      etaWindowEnd: shiftFromNow(10),
      notes: [
        {
          authorName: "Nadia Benali",
          authorRole: "TECHNICIAN",
          body: "Delayed 20 min by freight train crossing on NW 15th. Customer notified via front counter.",
        },
      ],
    },
    {
      jobNumber: "JOB-107",
      customer: wattsHome,
      technician: marco,
      title: "Kitchen copper pinhole leak repair",
      tradeType: "Plumbing",
      priority: "NORMAL",
      status: "SCHEDULED",
      summary: "Slow drip above basement ceiling joist under sink supply riser.",
      scheduledStartAt: shiftFromNow(90),
      scheduledEndAt: shiftFromNow(165),
      enRouteAt: null,
      arrivedAt: null,
      completedAt: null,
      etaWindowStart: shiftFromNow(90),
      etaWindowEnd: shiftFromNow(120),
      notes: [],
    },
    {
      jobNumber: "JOB-108",
      customer: brooksHome,
      technician: nadia,
      title: "Radiant floor zone valve replacement",
      tradeType: "HVAC",
      priority: "NORMAL",
      status: "SCHEDULED",
      summary: "Upstairs bedroom zone stays cold; replace stuck actuator head and bleed air.",
      scheduledStartAt: shiftFromNow(110),
      scheduledEndAt: shiftFromNow(185),
      enRouteAt: null,
      arrivedAt: null,
      completedAt: null,
      etaWindowStart: shiftFromNow(110),
      etaWindowEnd: shiftFromNow(140),
      notes: [],
    },
    {
      jobNumber: "JOB-109",
      customer: cedarBakery,
      technician: greg,
      title: "Backflow preventer annual certification",
      tradeType: "Plumbing",
      priority: "NORMAL",
      status: "SCHEDULED",
      summary: "Annual city test on 1-inch RPZ assembly at rear meter room.",
      scheduledStartAt: shiftFromNow(120),
      scheduledEndAt: shiftFromNow(180),
      enRouteAt: null,
      arrivedAt: null,
      completedAt: null,
      etaWindowStart: shiftFromNow(120),
      etaWindowEnd: shiftFromNow(150),
      notes: [],
    },
    {
      jobNumber: "JOB-110",
      customer: laurelDental,
      technician: null,
      title: "Compressor room condensate drain backup",
      tradeType: "Maintenance",
      priority: "URGENT",
      status: "SCHEDULED",
      summary: "Water pooling under vacuum pump pan. Needs same-day dispatch.",
      scheduledStartAt: shiftFromNow(105),
      scheduledEndAt: shiftFromNow(165),
      enRouteAt: null,
      arrivedAt: null,
      completedAt: null,
      etaWindowStart: shiftFromNow(105),
      etaWindowEnd: shiftFromNow(135),
      notes: [
        {
          authorName: "Ray Castellano",
          authorRole: "DISPATCHER",
          body: "Called in at reception. Overlaps Marco's afternoon slot; check Tanya or Greg availability.",
        },
      ],
    },
  ];

  for (const spec of jobsSpec) {
    await prisma.job.create({
      data: {
        jobNumber: spec.jobNumber,
        companyId,
        customerId: spec.customer.id,
        technicianId: spec.technician?.id ?? null,
        title: spec.title,
        tradeType: spec.tradeType,
        priority: spec.priority,
        status: spec.status,
        serviceAddress: spec.customer.serviceAddress,
        summary: spec.summary,
        scheduledStartAt: spec.scheduledStartAt,
        scheduledEndAt: spec.scheduledEndAt,
        etaWindowStart: spec.etaWindowStart,
        etaWindowEnd: spec.etaWindowEnd,
        enRouteAt: spec.enRouteAt,
        arrivedAt: spec.arrivedAt,
        completedAt: spec.completedAt,
        statusToken: generateStatusToken(),
        notes: {
          create: spec.notes,
        },
      },
    });
  }

  return companyRecord;
}

export async function ensureDemoCompany() {
  return seedDemoCompany({ reset: false });
}
