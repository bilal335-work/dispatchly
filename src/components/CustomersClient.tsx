"use client";

import { useState } from "react";
import { MapPin, Phone, Plus, Search } from "lucide-react";
import type { DispatchCustomer } from "@/lib/types";

export function CustomersClient({
  initialCustomers,
}: {
  initialCustomers: DispatchCustomer[];
}) {
  const [customers, setCustomers] = useState<DispatchCustomer[]>(initialCustomers);
  const [search, setSearch] = useState("");
  const [name, setName] = useState("");
  const [contactName, setContactName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [serviceAddress, setServiceAddress] = useState("");
  const [accessNotes, setAccessNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const filtered = customers.filter((c) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      c.name.toLowerCase().includes(q) ||
      c.contactName.toLowerCase().includes(q) ||
      c.serviceAddress.toLowerCase().includes(q) ||
      c.phone.toLowerCase().includes(q)
    );
  });

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/customers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          contactName,
          phone,
          email,
          serviceAddress,
          accessNotes,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        customer?: DispatchCustomer;
        error?: string;
      };
      if (!res.ok || !data.customer) {
        throw new Error(data.error || "Could not create customer.");
      }
      setCustomers((prev) =>
        [...prev, data.customer!].sort((a, b) => a.name.localeCompare(b.name))
      );
      setName("");
      setContactName("");
      setPhone("");
      setEmail("");
      setServiceAddress("");
      setAccessNotes("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to add customer.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <section className="space-y-4 lg:col-span-8">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-[#d4d9d2] bg-[#ffffff] p-4">
          <div>
            <h1 className="text-xl font-bold text-[#161b18]">
              Customers &amp; Service Addresses
            </h1>
            <p className="text-xs text-[#525b56]">
              {customers.length} customer record{customers.length === 1 ? "" : "s"}
            </p>
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-[#525b56]" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name or address..."
              className="w-full rounded border border-[#d4d9d2] bg-[#f4f5f3] py-1.5 pl-8 pr-3 text-xs outline-none focus:border-[#161b18] focus:bg-[#ffffff]"
            />
          </div>
        </div>

        <div className="divide-y divide-[#d4d9d2] rounded-md border border-[#d4d9d2] bg-[#ffffff]">
          {filtered.length === 0 ? (
            <p className="p-6 text-sm text-[#525b56]">No matching customers.</p>
          ) : (
            filtered.map((customer) => (
              <div key={customer.id} className="p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-bold text-[#161b18]">
                      {customer.name}
                    </h2>
                    {customer.contactName ? (
                      <p className="text-xs text-[#525b56]">
                        Contact: {customer.contactName}
                      </p>
                    ) : null}
                  </div>
                  <span className="font-mono-num rounded border border-[#d4d9d2] bg-[#f4f5f3] px-2 py-0.5 text-xs font-medium text-[#525b56]">
                    {customer._count?.jobs ?? 0} job
                    {(customer._count?.jobs ?? 0) === 1 ? "" : "s"}
                  </span>
                </div>

                <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-xs text-[#525b56]">
                  <span className="flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5" />
                    {customer.serviceAddress}
                  </span>
                  {customer.phone ? (
                    <span className="flex items-center gap-1">
                      <Phone className="h-3.5 w-3.5" />
                      {customer.phone}
                    </span>
                  ) : null}
                </div>

                {customer.accessNotes ? (
                  <p className="mt-2 rounded bg-[#eaede9]/70 px-2.5 py-1.5 text-xs text-[#161b18]">
                    <span className="font-semibold">Access:</span>{" "}
                    {customer.accessNotes}
                  </p>
                ) : null}
              </div>
            ))
          )}
        </div>
      </section>

      <aside className="lg:col-span-4">
        <form
          onSubmit={handleCreate}
          className="space-y-3 rounded-md border border-[#d4d9d2] bg-[#ffffff] p-5"
        >
          <div className="flex items-center gap-2 border-b border-[#eaede9] pb-3">
            <Plus className="h-4 w-4 text-[#c24914]" />
            <h2 className="text-sm font-bold text-[#161b18]">Add customer</h2>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase text-[#525b56]">
              Customer / property name
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Hawthorne Market"
              className="mt-1 w-full rounded border border-[#d4d9d2] px-3 py-1.5 text-sm outline-none focus:border-[#161b18]"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold uppercase text-[#525b56]">
                Contact person
              </label>
              <input
                type="text"
                value={contactName}
                onChange={(e) => setContactName(e.target.value)}
                className="mt-1 w-full rounded border border-[#d4d9d2] px-3 py-1.5 text-sm outline-none focus:border-[#161b18]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-[#525b56]">
                Phone
              </label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="(503) 555-0155"
                className="mt-1 w-full rounded border border-[#d4d9d2] px-3 py-1.5 text-sm outline-none focus:border-[#161b18]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase text-[#525b56]">
              Email
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1 w-full rounded border border-[#d4d9d2] px-3 py-1.5 text-sm outline-none focus:border-[#161b18]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase text-[#525b56]">
              Service address
            </label>
            <input
              type="text"
              required
              value={serviceAddress}
              onChange={(e) => setServiceAddress(e.target.value)}
              placeholder="3412 SE Hawthorne Blvd, Portland, OR"
              className="mt-1 w-full rounded border border-[#d4d9d2] px-3 py-1.5 text-sm outline-none focus:border-[#161b18]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase text-[#525b56]">
              Gate / access notes
            </label>
            <textarea
              rows={2}
              value={accessNotes}
              onChange={(e) => setAccessNotes(e.target.value)}
              placeholder="Side gate code, parking spot, dog warning..."
              className="mt-1 w-full rounded border border-[#d4d9d2] px-3 py-1.5 text-sm outline-none focus:border-[#161b18]"
            />
          </div>

          {error ? (
            <p className="rounded border border-red-300 bg-red-50 px-3 py-2 text-xs text-red-900">
              {error}
            </p>
          ) : null}

          <button
            type="submit"
            disabled={saving}
            className="w-full rounded bg-[#c24914] px-4 py-2 text-sm font-semibold text-[#ffffff] hover:bg-[#9f390d] disabled:opacity-60"
          >
            {saving ? "Saving..." : "Save customer"}
          </button>
        </form>
      </aside>
    </div>
  );
}
