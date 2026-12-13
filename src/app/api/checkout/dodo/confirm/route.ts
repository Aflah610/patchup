import { z } from "zod";
import { dodoConfigured } from "@/lib/env";
import { HttpError, json, limit, parseBody, requireUser, route } from "@/lib/server/api";
import { confirmDodoReturn, dodoClient } from "@/lib/server/payments/dodo";
import { PaymentError } from "@/lib/server/payments/service";
import { repo } from "@/lib/server/repo";

/** Called when the buyer returns from Dodo checkout. Re-checks the payment with Dodo before granting access. */
export const POST = route(async (req: Request) => {
  if (!dodoConfigured) throw new HttpError(404, "Not found.");
  limit(req, "verify", 20);
  const user = await requireUser();
  const b = await parseBody(req, z.object({ paymentId: z.string().regex(/^[A-Za-z0-9_-]{1,100}$/) }));
  try {
    return json(await confirmDodoReturn(repo(), dodoClient(), user.id, b.paymentId));
  } catch (e) {
    if (e instanceof PaymentError) throw new HttpError(e.code === "not_paid" ? 409 : 400, e.message);
    throw e;
  }
});
