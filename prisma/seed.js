const { PrismaClient } = require("@prisma/client");
const bcrypt = require("bcryptjs");

const prisma = new PrismaClient();

function addDays(days, hour = 9) {
  const date = new Date();
  date.setHours(hour, 0, 0, 0);
  date.setDate(date.getDate() + days);
  return date;
}

async function main() {
  const password = await bcrypt.hash("password123", 10);

  const user = await prisma.user.upsert({
    where: { email: "demo@kanban.dev" },
    update: {
      name: "Demo User",
      password,
    },
    create: {
      email: "demo@kanban.dev",
      name: "Demo User",
      password,
    },
  });

  await prisma.board.deleteMany({
    where: { ownerId: user.id },
  });

  const boards = [
    {
      title: "Product Launch Sprint",
      columns: [
        { title: "Research", position: 0 },
        { title: "Design", position: 1 },
        { title: "Build", position: 2 },
        { title: "Review", position: 3 },
        { title: "Done", position: 4 },
      ],
      cards: [
        {
          title: "Finalize launch checklist",
          description: "Give the release team one source of truth for launch day.",
          priority: "HIGH",
          dueDate: addDays(2),
          columnIndex: 3,
        },
        {
          title: "Landing page copy sweep",
          description: "Tighten the hero section so the product story lands fast.",
          priority: "MEDIUM",
          dueDate: addDays(1),
          columnIndex: 1,
        },
        {
          title: "Press kit assets",
          description: "Package screenshots, logos, and feature callouts for media.",
          priority: "HIGH",
          dueDate: addDays(-1),
          columnIndex: 2,
        },
        {
          title: "QA mobile checkout",
          description: "Check the purchase flow on smaller screens and slow networks.",
          priority: "MEDIUM",
          dueDate: addDays(5),
          columnIndex: 2,
        },
        {
          title: "Publish launch notes",
          description: "Move this over when the final release goes live.",
          priority: "LOW",
          dueDate: addDays(8),
          columnIndex: 4,
        },
      ],
      activity: [
        {
          action: "CARD_CREATED",
          message: "Created the launch checklist and copied it into Review.",
        },
        {
          action: "CARD_MOVED",
          message: "Moved the press kit assets into Build after design approval.",
        },
        {
          action: "COLUMN_CREATED",
          message: "Added the Review column so sign-off work has a home.",
        },
      ],
    },
    {
      title: "Support Triage Hub",
      columns: [
        { title: "New", position: 0 },
        { title: "Investigating", position: 1 },
        { title: "Waiting on Customer", position: 2 },
        { title: "Resolved", position: 3 },
      ],
      cards: [
        {
          title: "Payment failure on checkout",
          description: "Users report an error when paying with saved cards.",
          priority: "HIGH",
          dueDate: addDays(-2),
          columnIndex: 0,
        },
        {
          title: "Refund status follow-up",
          description: "Customer is waiting on a clear ETA and receipt copy.",
          priority: "LOW",
          dueDate: addDays(1),
          columnIndex: 2,
        },
        {
          title: "Webhook retries spike",
          description: "Investigate whether a vendor outage caused duplicate events.",
          priority: "HIGH",
          dueDate: addDays(0),
          columnIndex: 1,
        },
        {
          title: "Password reset confusion",
          description: "Clarify copy around the reset email and link expiry.",
          priority: "MEDIUM",
          dueDate: addDays(3),
          columnIndex: 3,
        },
      ],
      activity: [
        {
          action: "CARD_UPDATED",
          message: "Updated the webhook issue with the latest investigation notes.",
        },
        {
          action: "CARD_MOVED",
          message: "Moved the refund follow-up to Waiting on Customer.",
        },
        {
          action: "CARD_CREATED",
          message: "Logged a new password reset ticket from support chat.",
        },
      ],
    },
    {
      title: "Personal Ops",
      columns: [
        { title: "Inbox", position: 0 },
        { title: "This Week", position: 1 },
        { title: "Someday", position: 2 },
        { title: "Done", position: 3 },
      ],
      cards: [
        {
          title: "Book dentist appointment",
          description: "A simple life-admin task with a real deadline attached.",
          priority: "MEDIUM",
          dueDate: addDays(4),
          columnIndex: 1,
        },
        {
          title: "Renew domain name",
          description: "Keep the side project online without a surprise expiry.",
          priority: "HIGH",
          dueDate: addDays(6),
          columnIndex: 1,
        },
        {
          title: "Plan July trip",
          description: "List places, dates, and the budget before booking anything.",
          priority: "LOW",
          dueDate: addDays(10),
          columnIndex: 2,
        },
        {
          title: "Clean up desk",
          description: "Small, satisfying win that makes the workspace easier to use.",
          priority: "LOW",
          dueDate: addDays(-1),
          columnIndex: 3,
        },
      ],
      activity: [
        {
          action: "COLUMN_CREATED",
          message: "Set up a Done column to close out finished chores.",
        },
        {
          action: "CARD_CREATED",
          message: "Added a reminder to renew the domain before it expires.",
        },
        {
          action: "CARD_MOVED",
          message: "Moved clean up desk into Done after finishing it.",
        },
      ],
    },
    {
      title: "Product Roadmap",
      columns: [
        { title: "Discovery", position: 0 },
        { title: "Next Up", position: 1 },
        { title: "Building", position: 2 },
        { title: "Launch Ready", position: 3 },
        { title: "Shipped", position: 4 },
      ],
      cards: [
        {
          title: "Validate pricing page experiment",
          description: "Check conversion lift on the new pricing layout and testimonial stack.",
          priority: "HIGH",
          dueDate: addDays(-1),
          columnIndex: 0,
        },
        {
          title: "Draft onboarding checklist",
          description: "Make the first session feel obvious, short, and confidence-building.",
          priority: "HIGH",
          dueDate: addDays(1),
          columnIndex: 0,
        },
        {
          title: "Customer interview notes synthesis",
          description: "Turn five calls into one priority summary for the team.",
          priority: "MEDIUM",
          dueDate: addDays(2),
          columnIndex: 0,
        },
        {
          title: "Refine empty state copy",
          description: "Make the empty dashboard explain itself better for first-time users.",
          priority: "LOW",
          dueDate: addDays(3),
          columnIndex: 1,
        },
        {
          title: "Create release checklist",
          description: "Ensure design, support, and engineering all sign off before launch.",
          priority: "HIGH",
          dueDate: addDays(4),
          columnIndex: 1,
        },
        {
          title: "Build activity summary panel",
          description: "Show recent changes so the board feels alive and easier to read.",
          priority: "HIGH",
          dueDate: addDays(5),
          columnIndex: 2,
        },
        {
          title: "Add roadmap filters",
          description: "Let teams slice by theme, quarter, and status for easier planning.",
          priority: "MEDIUM",
          dueDate: addDays(6),
          columnIndex: 2,
        },
        {
          title: "QA mobile onboarding flow",
          description: "Catch layout issues before the launch announcement goes live.",
          priority: "HIGH",
          dueDate: addDays(7),
          columnIndex: 2,
        },
        {
          title: "Prepare launch blog draft",
          description: "Turn the feature story into a post the marketing team can polish.",
          priority: "MEDIUM",
          dueDate: addDays(8),
          columnIndex: 3,
        },
        {
          title: "Sales enablement notes",
          description: "Package the new feature story, positioning, and FAQ into a single doc.",
          priority: "LOW",
          dueDate: addDays(9),
          columnIndex: 3,
        },
        {
          title: "Beta feedback digest",
          description: "Summarize what the pilot users said so the next cycle is sharper.",
          priority: "MEDIUM",
          dueDate: addDays(10),
          columnIndex: 4,
        },
        {
          title: "Public roadmap snapshot",
          description: "A finished example of how work can flow all the way through.",
          priority: "LOW",
          dueDate: addDays(-3),
          columnIndex: 4,
        },
      ],
      activity: [
        {
          action: "CARD_CREATED",
          message: "Added the pricing page experiment after the latest growth review.",
        },
        {
          action: "CARD_MOVED",
          message: "Moved onboarding checklist from Next Up into Discovery for more research.",
        },
        {
          action: "CARD_UPDATED",
          message: "Expanded the launch checklist with support and QA handoff steps.",
        },
        {
          action: "CARD_MOVED",
          message: "Sent the beta feedback digest to Shipped after the pilot finished.",
        },
        {
          action: "COLUMN_CREATED",
          message: "Created the Launch Ready column so pre-release work has a visible stage.",
        },
        {
          action: "CARD_CREATED",
          message: "Logged a public roadmap snapshot to show what done looks like.",
        },
      ],
    },
  ];

  const createdBoards = [];

  for (const boardSeed of boards) {
    const board = await prisma.board.create({
      data: {
        title: boardSeed.title,
        ownerId: user.id,
        columns: {
          create: boardSeed.columns.map((column) => ({
            title: column.title,
            position: column.position,
          })),
        },
        activity: {
          create: boardSeed.activity,
        },
      },
      include: {
        columns: {
          orderBy: { position: "asc" },
        },
      },
    });
    createdBoards.push(board);
  }

  for (let i = 0; i < boards.length; i += 1) {
    const boardRecord = createdBoards[i];
    const boardSeed = boards[i];
    const columnsByIndex = boardRecord.columns;

    for (const cardSeed of boardSeed.cards) {
      await prisma.card.create({
        data: {
          title: cardSeed.title,
          description: cardSeed.description,
          priority: cardSeed.priority,
          dueDate: cardSeed.dueDate,
          position: 0,
          columnId: columnsByIndex[cardSeed.columnIndex].id,
        },
      });
    }
  }

  console.log("Seeded demo workspace for:", user.email);
  console.log("Password:", "password123");
  console.log("Boards:");
  boards.forEach((board) => console.log("-", board.title));
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
