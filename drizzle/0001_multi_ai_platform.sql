CREATE TYPE "model_type" AS ENUM('text-to-image', 'text-to-video', 'image-to-video');
--> statement-breakpoint
CREATE TYPE "transaction_type" AS ENUM('credit_purchase', 'credit_usage', 'credit_refund');
--> statement-breakpoint
CREATE TYPE "transaction_status" AS ENUM('pending', 'completed', 'failed', 'cancelled');
--> statement-breakpoint
CREATE TYPE "generation_status" AS ENUM('pending', 'processing', 'completed', 'failed', 'cancelled');
--> statement-breakpoint
CREATE TABLE "user_credits" (
	"user_id" text PRIMARY KEY NOT NULL,
	"balance" decimal(10,2) DEFAULT 0.00 NOT NULL,
	"total_earned" decimal(10,2) DEFAULT 0.00 NOT NULL,
	"total_spent" decimal(10,2) DEFAULT 0.00 NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "ai_models" (
	"id" uuid DEFAULT gen_random_uuid() PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"description" text,
	"replicate_model_id" text NOT NULL,
	"type" "model_type" NOT NULL,
	"cost_per_generation" decimal(8,2) NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"max_input_length" integer,
	"settings" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "ai_models_replicate_model_id_unique" UNIQUE("replicate_model_id")
);
--> statement-breakpoint
CREATE TABLE "generation_history" (
	"id" uuid DEFAULT gen_random_uuid() PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"model_id" uuid NOT NULL,
	"input_prompt" text,
	"input_file_url" text,
	"output_url" text,
	"status" "generation_status" DEFAULT 'pending' NOT NULL,
	"cost" decimal(8,2) NOT NULL,
	"replicate_job_id" text,
	"error_message" text,
	"metadata" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	"completed_at" timestamp
);
--> statement-breakpoint
CREATE TABLE "transactions" (
	"id" uuid DEFAULT gen_random_uuid() PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"amount" decimal(10,2) NOT NULL,
	"type" "transaction_type" NOT NULL,
	"status" "transaction_status" DEFAULT 'pending' NOT NULL,
	"stripe_payment_id" text,
	"stripe_checkout_id" text,
	"description" text,
	"metadata" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	"completed_at" timestamp,
	CONSTRAINT "transactions_stripe_payment_id_unique" UNIQUE("stripe_payment_id"),
	CONSTRAINT "transactions_stripe_checkout_id_unique" UNIQUE("stripe_checkout_id")
);
--> statement-breakpoint
CREATE INDEX "user_credits_user_id_idx" ON "user_credits" ("user_id");
--> statement-breakpoint
CREATE INDEX "ai_models_replicate_model_id_idx" ON "ai_models" ("replicate_model_id");
--> statement-breakpoint
CREATE INDEX "ai_models_type_idx" ON "ai_models" ("type");
--> statement-breakpoint
CREATE INDEX "ai_models_is_active_idx" ON "ai_models" ("is_active");
--> statement-breakpoint
CREATE INDEX "generation_history_user_id_idx" ON "generation_history" ("user_id");
--> statement-breakpoint
CREATE INDEX "generation_history_model_id_idx" ON "generation_history" ("model_id");
--> statement-breakpoint
CREATE INDEX "generation_history_status_idx" ON "generation_history" ("status");
--> statement-breakpoint
CREATE INDEX "generation_history_created_at_idx" ON "generation_history" ("created_at");
--> statement-breakpoint
CREATE INDEX "generation_history_replicate_job_id_idx" ON "generation_history" ("replicate_job_id");
--> statement-breakpoint
CREATE INDEX "transactions_user_id_idx" ON "transactions" ("user_id");
--> statement-breakpoint
CREATE INDEX "transactions_type_idx" ON "transactions" ("type");
--> statement-breakpoint
CREATE INDEX "transactions_status_idx" ON "transactions" ("status");
--> statement-breakpoint
CREATE INDEX "transactions_stripe_payment_id_idx" ON "transactions" ("stripe_payment_id");
--> statement-breakpoint
CREATE INDEX "transactions_created_at_idx" ON "transactions" ("created_at");
--> statement-breakpoint
ALTER TABLE "user_credits" ADD CONSTRAINT "user_credits_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "generation_history" ADD CONSTRAINT "generation_history_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "generation_history" ADD CONSTRAINT "generation_history_model_id_ai_models_id_fk" FOREIGN KEY ("model_id") REFERENCES "public"."ai_models"("id") ON DELETE restrict ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;