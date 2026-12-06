import { NextResponse } from 'next/server';
import { z } from 'zod';
import { validateC2BTransaction } from '@/lib/billing-engine';
import { createSeedState } from '@/lib/seed-data';

const c2bSchema = z.object({
  accountId: z.string().min(1).default('acc-wisemuka'),
  billRefNumber: z.string(),
  amount: z.number().positive(),
  mpesaReceipt: z.string().optional(),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = c2bSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { ResultCode: 'C2B00013', ResultDesc: 'Invalid C2B payload' },
        { status: 400 }
      );
    }

    const seed = createSeedState();
    const result = validateC2BTransaction({
      accountId: parsed.data.accountId,
      billRefNumber: parsed.data.billRefNumber,
      amount: parsed.data.amount,
      mpesaReceipt: parsed.data.mpesaReceipt,
      units: seed.units,
      leases: seed.leases,
      tenants: seed.tenants,
      existingPayments: seed.payments,
    });

    return NextResponse.json({
      ResultCode: result.resultCode,
      ResultDesc: result.resultDesc,
      accepted: result.accepted,
    });
  } catch {
    return NextResponse.json(
      { ResultCode: 'C2B00013', ResultDesc: 'Malformed JSON body' },
      { status: 400 }
    );
  }
}
