import { Kafka, logLevel } from "kafkajs";

// Available Kafka Topics
export const TOPICS = {
  BOARD_EVENTS: "board-events",
  NOTIFICATIONS: "notifications",
};

// Standard Domain Event Actions
export const EVENT_ACTIONS = {
  CARD_CREATED: "CARD_CREATED",
  CARD_MOVED: "CARD_MOVED",
  CARD_UPDATED: "CARD_UPDATED",
  CARD_DELETED: "CARD_DELETED",
  COLUMN_CREATED: "COLUMN_CREATED",
  COLUMN_MOVED: "COLUMN_MOVED",
  COMMENT_ADDED: "COMMENT_ADDED",
  COLLABORATOR_ADDED: "COLLABORATOR_ADDED",
};

let kafkaInstance = null;
let producer = null;
let isConnecting = false;
let isConnected = false;

/**
 * Initializes the Kafka client & singleton producer.
 */
function getKafkaClient() {
  if (!kafkaInstance) {
    const brokers = (process.env.KAFKA_BROKERS || "localhost:9092").split(",");
    kafkaInstance = new Kafka({
      clientId: process.env.KAFKA_CLIENT_ID || "focusdesk-app",
      brokers,
      logLevel: logLevel.NOTHING, // Keep logs clean
      retry: {
        initialRetryTime: 300,
        retries: 2,
      },
    });
  }
  return kafkaInstance;
}

/**
 * Returns a connected producer or null if Kafka is offline.
 */
async function getProducer() {
  if (isConnected && producer) return producer;
  if (isConnecting) return null;

  try {
    isConnecting = true;
    const kafka = getKafkaClient();
    producer = kafka.producer();
    await producer.connect();
    isConnected = true;
    console.log(" [Kafka] Producer successfully connected to broker");
    return producer;
  } catch (error) {
    // If Kafka is not running, we degrade gracefully without breaking API routes
    producer = null;
    isConnected = false;
    return null;
  } finally {
    isConnecting = false;
  }
}

/**
 * Emits a domain event to Kafka.
 * 
 * Why partition by boardId?
 * In Kafka High-Level Design, using boardId as the Partition Key guarantees
 * that all operations on the SAME board are processed in strict causal order,
 * while operations on DIFFERENT boards are processed in parallel across partitions.
 *
 * @param {Object} params
 * @param {string} params.boardId - Target board ID (used as Kafka partition key)
 * @param {string} params.action - e.g. 'CARD_MOVED', 'CARD_CREATED'
 * @param {string} params.message - Human-readable description
 * @param {string} [params.actorId] - ID of the user performing the action
 * @param {Object} [params.payload] - Additional data (e.g. card details, diff)
 */
export async function emitBoardEvent({ boardId, action, message, actorId = null, payload = {} }) {
  const event = {
    eventId: `evt_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`,
    boardId,
    action,
    message,
    actorId,
    payload,
    timestamp: new Date().toISOString(),
  };

  try {
    const p = await getProducer();
    if (p) {
      await p.send({
        topic: TOPICS.BOARD_EVENTS,
        messages: [
          {
            key: boardId, // Partition key guarantees FIFO ordering per board
            value: JSON.stringify(event),
            headers: {
              action,
              source: "focusdesk-api",
            },
          },
        ],
      });
      console.log(` [Kafka Producer] Emitted "${action}" to topic "${TOPICS.BOARD_EVENTS}" (Board: ${boardId})`);
    } else {
      // Fallback log when Kafka is not running
      console.log(`ℹ️ [Kafka Offline] Event bypassed: ${action} - "${message}"`);
    }
  } catch (err) {
    console.warn(`⚠️ [Kafka Producer Warning] Failed to publish event: ${err.message}`);
  }

  return event;
}
