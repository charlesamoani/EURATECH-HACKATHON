-- CreateTable
CREATE TABLE "referral_counts" (
    "listing_id" TEXT NOT NULL,
    "month" TEXT NOT NULL,
    "count" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "referral_counts_pkey" PRIMARY KEY ("listing_id","month")
);

-- CreateTable
CREATE TABLE "partner_enquiries" (
    "id" TEXT NOT NULL,
    "payload" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expires_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "partner_enquiries_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "partner_enquiries_expires_at_idx" ON "partner_enquiries"("expires_at");
