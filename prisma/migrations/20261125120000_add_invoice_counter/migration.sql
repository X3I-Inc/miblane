-- CreateTable
CREATE TABLE "InvoiceCounter" (
    "year" INTEGER NOT NULL,
    "last" INTEGER NOT NULL,

    CONSTRAINT "InvoiceCounter_pkey" PRIMARY KEY ("year")
);

-- Carry on from the invoices already issued, so numbering continues where
-- the old count-based numbering left off.
INSERT INTO "InvoiceCounter" ("year", "last")
SELECT CAST(split_part("number", '-', 2) AS INTEGER), MAX(CAST(split_part("number", '-', 3) AS INTEGER))
FROM "Invoice"
WHERE "number" ~ '^INV-[0-9]{4}-[0-9]+$'
GROUP BY 1;
