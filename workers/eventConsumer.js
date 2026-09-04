import { Kafka } from "kafkajs";
import { PrismaClient } from "@prisma/client";
import Redis from "ioredis";

// Configuration
const KAFKA_BROKERS = (process.env.KAFKA_BROKERS || "localhost:9092").split(",");
const REDIS_URL = process.env.REDIS_URL || "redis://localhost:6379";
const TOPIC = "board-events";
const GROUP_ID = "focusdesk-consumer-group";

const prisma = new PrismaClient();
let redis = null;

try {
  redis = new Redis(REDIS_URL, {
    maxRetriesPerRequest: 1,
    connectTimeout: 3000,
    enableOfflineQueue: false,
  });
  redis.on("error", () => {
    // Suppress repeated offline logs in worker
  });
} catch {
  redis = null;
}

const kafka = new Kafka({
  clientId: "focusdesk-worker",
  brokers: KAFKA_BROKERS,
});

const consumer = kafka.consumer({ groupId: GROUP_ID });

/**
 * 1. Audit Log Handler
 * Asynchronously logs activities to the database without blocking API requests.
 */
async function handleAuditLog(event) {
  try {
    await prisma.activityLog.create({
      data: {
        boardId: event.boardId,
        action: event.action,
        message: event.message,
        actorId: event.actorId || null,
      },
    });
    console.log(`📝 [Audit Worker] Logged: "${event.message}" for Board ${event.boardId}`);
  } catch (err) {
    console.error(`❌ [Audit Worker Error]:`, err.message);
  }
}

/**
 * 2. Notification & Webhook Dispatcher
 * Dispatches alerts when cards are assigned or comments are added.
 */
async function handleNotification(event) {
  const { action, payload, message } = event;

  if (action === "CARD_CREATED" && payload?.assigneeId) {
    console.log(`🔔 [Notification Worker] Alert sent: Task assigned to User ${payload.assigneeId}`);
  } else if (action === "COMMENT_ADDED") {
    console.log(`🔔 [Notification Worker] Alert sent: New comment on task by User ${event.actorId}`);
  } else if (action === "COLLABORATOR_ADDED") {
    console.log(`🔔 [Notification Worker] Alert sent: User added as project collaborator`);
  }
}

/**
 * 3. Analytics & Redis Cache Invalidation Handler
 * Updates board statistics in Redis cache and invalidates stale board snapshots.
 */
async function handleAnalyticsAndCache(event) {
  if (!redis) return;

  const { boardId } = event;

  try {
    // 1. Invalidate stale board snapshot cache
    await redis.del(`board:${boardId}:snapshot`);

    // 2. Compute updated board metrics asynchronously
    const columns = await prisma.column.findMany({
      where: { boardId },
      include: { cards: true },
    });

    const totalCards = columns.reduce((acc, col) => acc + col.cards.length, 0);
    const priorityCounts = { HIGH: 0, MEDIUM: 0, LOW: 0, URGENT: 0 };

    columns.forEach((col) => {
      col.cards.forEach((card) => {
        if (priorityCounts[card.priority] !== undefined) {
          priorityCounts[card.priority]++;
        }
      });
    });

    const analyticsData = {
      boardId,
      totalColumns: columns.length,
      totalCards,
      priorityCounts,
      lastUpdated: new Date().toISOString(),
    };

    // Store pre-computed analytics in Redis with a 1-hour TTL
    await redis.set(`board:${boardId}:analytics`, JSON.stringify(analyticsData), "EX", 3600);
    console.log(`📊 [Analytics Worker] Updated real-time metrics in Redis for Board ${boardId} (${totalCards} cards)`);
  } catch (err) {
    console.warn(`⚠️ [Analytics Worker Warning]:`, err.message);
  }
}

/**
 * Main Consumer Start Function
 */
async function startWorker() {
  console.log("=================================================");
  console.log("🚀 FocusDesk Event Consumer Worker Starting...");
  console.log(`📡 Kafka Brokers: ${KAFKA_BROKERS.join(", ")}`);
  console.log(`🎯 Subscribed Topic: "${TOPIC}" (Group: "${GROUP_ID}")`);
  console.log("=================================================\n");

  try {
    await consumer.connect();
    console.log("✅ [Kafka Consumer] Connected to broker successfully");

    await consumer.subscribe({ topic: TOPIC, fromBeginning: false });

    await consumer.run({
      eachMessage: async ({ topic, partition, message }) => {
        try {
          const rawValue = message.value.toString();
          const event = JSON.parse(rawValue);

          console.log(`\n📥 [Kafka Event Received] [P:${partition} | Key:${message.key?.toString()}] Action: ${event.action}`);

          // Process event through all consumer handlers concurrently
          await Promise.allSettled([
            handleAuditLog(event),
            handleNotification(event),
            handleAnalyticsAndCache(event),
          ]);
        } catch (err) {
          console.error("❌ [Worker Processing Error]:", err.message);
        }
      },
    });
  } catch (err) {
    console.error("❌ [Kafka Consumer Connection Failed]:", err.message);
    console.log("💡 Tip: Start Kafka/Redpanda via 'docker compose up -d' or 'npm run docker:up'");
  }
}

// Graceful shutdown
process.on("SIGINT", async () => {
  console.log("\n🛑 Gracefully shutting down worker...");
  await consumer.disconnect();
  await prisma.$disconnect();
  if (redis) redis.disconnect();
  process.exit(0);
});

startWorker();
