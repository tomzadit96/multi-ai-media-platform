import {
    pgTable,
    text,
    integer,
    decimal,
    timestamp,
    boolean,
    uuid,
    pgEnum,
    index
} from "drizzle-orm/pg-core";
import { user } from "./auth";

// Enums for different types
export const modelTypeEnum = pgEnum('model_type', ['text-to-image', 'text-to-video', 'image-to-video']);
export const transactionTypeEnum = pgEnum('transaction_type', ['credit_purchase', 'credit_usage', 'credit_refund']);
export const transactionStatusEnum = pgEnum('transaction_status', ['pending', 'completed', 'failed', 'cancelled']);
export const generationStatusEnum = pgEnum('generation_status', ['pending', 'processing', 'completed', 'failed', 'cancelled']);

// User credits table
export const userCredits = pgTable("user_credits", {
    userId: text("user_id").primaryKey().references(() => user.id, { onDelete: "cascade" }),
    balance: decimal("balance", { precision: 10, scale: 2 }).notNull().default("0.00"),
    totalEarned: decimal("total_earned", { precision: 10, scale: 2 }).notNull().default("0.00"),
    totalSpent: decimal("total_spent", { precision: 10, scale: 2 }).notNull().default("0.00"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => ({
    userIdIdx: index("user_credits_user_id_idx").on(table.userId),
}));

// AI models table
export const aiModels = pgTable("ai_models", {
    id: uuid("id").defaultRandom().primaryKey(),
    name: text("name").notNull(),
    description: text("description"),
    replicateModelId: text("replicate_model_id").notNull().unique(),
    type: modelTypeEnum("type").notNull(),
    costPerGeneration: decimal("cost_per_generation", { precision: 8, scale: 2 }).notNull(),
    isActive: boolean("is_active").default(true).notNull(),
    maxInputLength: integer("max_input_length"),
    settings: text("settings"), // JSON string for model-specific settings
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => ({
    modelIdIdx: index("ai_models_replicate_model_id_idx").on(table.replicateModelId),
    typeIdx: index("ai_models_type_idx").on(table.type),
    activeIdx: index("ai_models_is_active_idx").on(table.isActive),
}));

// Generation history table
export const generationHistory = pgTable("generation_history", {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
    modelId: uuid("model_id").notNull().references(() => aiModels.id, { onDelete: "restrict" }),
    inputPrompt: text("input_prompt"),
    inputFileUrl: text("input_file_url"),
    outputUrl: text("output_url"),
    status: generationStatusEnum("status").default("pending").notNull(),
    cost: decimal("cost", { precision: 8, scale: 2 }).notNull(),
    replicateJobId: text("replicate_job_id"),
    errorMessage: text("error_message"),
    metadata: text("metadata"), // JSON string for additional metadata
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
    completedAt: timestamp("completed_at"),
}, (table) => ({
    userIdIdx: index("generation_history_user_id_idx").on(table.userId),
    modelIdIdx: index("generation_history_model_id_idx").on(table.modelId),
    statusIdx: index("generation_history_status_idx").on(table.status),
    createdAtIdx: index("generation_history_created_at_idx").on(table.createdAt),
    replicateJobIdIdx: index("generation_history_replicate_job_id_idx").on(table.replicateJobId),
}));

// Transactions table
export const transactions = pgTable("transactions", {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
    amount: decimal("amount", { precision: 10, scale: 2 }).notNull(),
    type: transactionTypeEnum("type").notNull(),
    status: transactionStatusEnum("status").default("pending").notNull(),
    stripePaymentId: text("stripe_payment_id").unique(),
    stripeCheckoutId: text("stripe_checkout_id").unique(),
    description: text("description"),
    metadata: text("metadata"), // JSON string for additional metadata
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
    completedAt: timestamp("completed_at"),
}, (table) => ({
    userIdIdx: index("transactions_user_id_idx").on(table.userId),
    typeIdx: index("transactions_type_idx").on(table.type),
    statusIdx: index("transactions_status_idx").on(table.status),
    stripePaymentIdIdx: index("transactions_stripe_payment_id_idx").on(table.stripePaymentId),
    createdAtIdx: index("transactions_created_at_idx").on(table.createdAt),
}));

// Export all types
export type UserCredits = typeof userCredits.$inferSelect;
export type NewUserCredits = typeof userCredits.$inferInsert;
export type AiModels = typeof aiModels.$inferSelect;
export type NewAiModels = typeof aiModels.$inferInsert;
export type GenerationHistory = typeof generationHistory.$inferSelect;
export type NewGenerationHistory = typeof generationHistory.$inferInsert;
export type Transactions = typeof transactions.$inferSelect;
export type NewTransactions = typeof transactions.$inferInsert;