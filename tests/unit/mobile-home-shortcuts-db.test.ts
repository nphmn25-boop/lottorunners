import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  asUser,
  createAuthUser,
  createMigratedDatabase,
  type TestDatabase,
} from "../helpers/pglite-supabase";

const customer = { id: "00000000-0000-4000-8000-000000000071", email: "shortcuts-a@example.test" };
const other = { id: "00000000-0000-4000-8000-000000000072", email: "shortcuts-b@example.test" };
const placeId = "00000000-0000-4000-8000-000000000073";
let db: TestDatabase;

beforeAll(async () => {
  db = await createMigratedDatabase();
  await createAuthUser(db, customer, { roles: "customer" });
  await createAuthUser(db, other, { roles: "customer" });
});
afterAll(async () => db?.close());

describe("customer shortcut storage", () => {
  it("rejects cross-account place links and direct writes", async () => {
    await asUser(
      db,
      customer,
      async () => {
        await expect(
          db.query("select public.save_customer_home_shortcuts($1, 0, $2::jsonb)", [
            customer.id,
            JSON.stringify([{ id: "gym", name: "Gym", placeId }]),
          ]),
        ).rejects.toThrow("invalid_saved_place");
      },
      async () => {
        await db.query(
          "insert into public.saved_places(id, user_id, label, address, lat, lng) values ($1,$2,'Other','Somewhere',0,0)",
          [placeId, other.id],
        );
      },
    );
    await asUser(db, customer, async () => {
      await expect(
        db.query("insert into public.customer_home_shortcuts(user_id) values ($1)", [customer.id]),
      ).rejects.toThrow();
    });
  });

  it("rejects a pending write after the signed-in account changes", async () => {
    await asUser(db, other, async () => {
      await expect(
        db.query("select public.save_customer_home_shortcuts($1, 0, '[]'::jsonb)", [customer.id]),
      ).rejects.toThrow("account_changed");
    });
  });

  it("distinguishes an empty list, detects stale versions and unlinks deleted places", async () => {
    await asUser(
      db,
      customer,
      async () => {
        const save = async (version: number, items: unknown[]) =>
          (
            await db.query<{
              result: { applied: boolean; version: number; items: { placeId: string | null }[] };
            }>("select public.save_customer_home_shortcuts($1,$2,$3::jsonb) as result", [
              customer.id,
              version,
              JSON.stringify(items),
            ])
          ).rows[0].result;
        expect(await save(0, [])).toMatchObject({ applied: true, version: 1, items: [] });
        expect(await save(0, [])).toMatchObject({ applied: false, version: 1 });
        expect(await save(1, [{ id: "gym", name: "Gym", placeId }])).toMatchObject({
          applied: true,
          version: 2,
        });
        await db.query("delete from public.saved_places where id = $1", [placeId]);
        expect(await save(2, [])).toMatchObject({
          applied: false,
          version: 3,
          items: [{ placeId: null }],
        });
      },
      async () => {
        await db.query(
          "insert into public.saved_places(id, user_id, label, address, lat, lng) values ($1,$2,'Home','Somewhere',0,0)",
          [placeId, customer.id],
        );
      },
    );
  });
});
