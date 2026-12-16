"use client";

import { useEffect, useState } from "react";
import { MapPin, Phone, Plus } from "lucide-react";
import { ExpandingSearch } from "@/components/ExpandingSearch";
import type { DispatchCustomer } from "@/lib/types";

const CUSTOMERS_SEARCH_KEY = "dispatchly:customers:search";

export function CustomersClient({
  initialCustomers,
}: {
  initialCustomers: DispatchCustomer[];
}) {
  const [customers, setCustomers] = useState<DispatchCustomer[]>(initialCustomers);
  const [search, setSearch] = useState("");
  const [restored, setRestored] = useState(false);
  const [name, setName] = useState("");
  const [contactName, setContactName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [serviceAddress, setServiceAddress] = useState("");
  const [accessNotes, setAccessNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(CUSTOMERS_SEARCH_KEY);
      if (saved !== null) {
        setSearch(saved);
      }
    } catch {
      // Ignore storage access errors
    }
    setRestored(true);
  }, []);

  useEffect(() => {
    if (!restored) return;
    try {
      sessionStorage.setItem(CUSTOMERS_SEARCH_KEY, search);
    } catch {
      // Ignore storage access errors
    }
  }, [search, restored]);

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
    <div className="grid gap-4 text-[13px] lg:grid-cols-12">
      <section className="border border-[#b4c5d4] bg-[#f7fafc] lg:col-span-8">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#b4c5d4] bg-[#e2eaf1] px-4 py-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#4d6379]">
              Directory · {customers.length} record{customers.length === 1 ? "" : "s"}
            </p>
            <h1 className="font-cond text-[34px] font-bold uppercase leading-none tracking-wide text-[#0d2138]">
              Customers &amp; Service Addresses
            </h1>
          </div>
          <ExpandingSearch
            value={search}
            onChange={setSearch}
            placeholder="Search name or address..."
            label="Search customers"
          />
        </div>

        <div className="ledger-zebra divide-y divide-[#b4c5d4]">
          {customers.length === 0 ? (
            <div className="p-6">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#4d6379]">
                No Customers
              </p>
              <p className="mt-1 text-[14px] font-bold text-[#0d2138]">
                No customers yet.
              </p>
              <p className="mt-1 max-w-[65ch] text-[13px] text-[#4d6379]">
                Add the first service address with the add customer form.
              </p>
            </div>
          ) : filtered.length === 0 ? (
            <div className="flex flex-wrap items-center justify-between gap-3 p-6">
              <p className="text-[13px] text-[#4d6379]">
                No customers match your search.
              </p>
              <button
                type="button"
                onClick={() => setSearch("")}
                className="rounded-[2px] border border-[#b4c5d4] bg-[#f7fafc] px-3 py-1.5 text-[12px] font-semibold text-[#0d2138] hover:bg-[#e2eaf1]"
              >
                Clear search
              </button>
            </div>
          ) : (
            filtered.map((customer) => (
              <div key={customer.id} className="px-4 py-3 hover:bg-[#e2eaf1]/60">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h2 className="text-[14px] font-bold text-[#0d2138]">
                      {customer.name}
                    </h2>
                    {customer.contactName ? (
                      <p className="text-[12px] text-[#4d6379]">
                        Contact: {customer.contactName}
                      </p>
                    ) : null}
                  </div>
                  <span className="font-mono-num border border-[#b4c5d4] bg-[#e2eaf1] px-2 py-0.5 text-[11px] font-semibold text-[#0d2138]">
                    {customer._count?.jobs ?? 0} job
                    {(customer._count?.jobs ?? 0) === 1 ? "" : "s"}
                  </span>
                </div>

                <div className="mt-1.5 flex flex-wrap gap-x-5 gap-y-1 text-[12px] text-[#4d6379]">
                  <span className="flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5" />
                    {customer.serviceAddress}
                  </span>
                  {customer.phone ? (
                    <span className="font-mono-num flex items-center gap-1">
                      <Phone className="h-3.5 w-3.5" />
                      {customer.phone}
                    </span>
                  ) : null}
                </div>

                {customer.accessNotes ? (
                  <p className="mt-2 border border-[#b4c5d4] bg-[#e2eaf1] px-2.5 py-1.5 text-[12px] text-[#0d2138]">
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
          className="space-y-3 border border-[#b4c5d4] bg-[#f7fafc] p-5"
        >
          <div className="flex items-center gap-2 border-b border-[#b4c5d4] pb-3">
            <Plus className="h-4 w-4 text-[#d9480f]" />
            <h2 className="text-[12px] font-bold uppercase tracking-wider text-[#0d2138]">
              Add customer
            </h2>
          </div>

          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#4d6379]">
              Customer / property name
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Hawthorne Market"
              className="mt-1 w-full rounded-[2px] border border-[#b4c5d4] px-3 py-1.5 text-[13px] text-[#0d2138] outline-none focus:border-[#0d2138]"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#4d6379]">
                Contact person
              </label>
              <input
                type="text"
                value={contactName}
                onChange={(e) => setContactName(e.target.value)}
                className="mt-1 w-full rounded-[2px] border border-[#b4c5d4] px-3 py-1.5 text-[13px] text-[#0d2138] outline-none focus:border-[#0d2138]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#4d6379]">
                Phone
              </label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="(503) 555-0155"
                className="mt-1 w-full rounded-[2px] border border-[#b4c5d4] px-3 py-1.5 text-[13px] text-[#0d2138] outline-none focus:border-[#0d2138]"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#4d6379]">
              Email
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1 w-full rounded-[2px] border border-[#b4c5d4] px-3 py-1.5 text-[13px] text-[#0d2138] outline-none focus:border-[#0d2138]"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#4d6379]">
              Service address
            </label>
            <input
              type="text"
              required
              value={serviceAddress}
              onChange={(e) => setServiceAddress(e.target.value)}
              placeholder="3412 SE Hawthorne Blvd, Portland, OR"
              className="mt-1 w-full rounded-[2px] border border-[#b4c5d4] px-3 py-1.5 text-[13px] text-[#0d2138] outline-none focus:border-[#0d2138]"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#4d6379]">
              Gate / access notes
            </label>
            <textarea
              rows={2}
              value={accessNotes}
              onChange={(e) => setAccessNotes(e.target.value)}
              placeholder="Side gate code, parking spot, dog warning..."
              className="mt-1 w-full rounded-[2px] border border-[#b4c5d4] px-3 py-1.5 text-[13px] text-[#0d2138] outline-none focus:border-[#0d2138]"
            />
          </div>

          {error ? (
            <p className="border border-[#d9480f] bg-[#e2eaf1] px-3 py-2 text-[12px] text-[#b93c0b]">
              {error}
            </p>
          ) : null}

          <button
            type="submit"
            disabled={saving}
            className="w-full rounded-[2px] bg-[#d9480f] px-4 py-2 text-[13px] font-semibold text-[#ffffff] hover:bg-[#b93c0b] disabled:opacity-60"
          >
            {saving ? "Saving..." : "Save customer"}
          </button>
        </form>
      </aside>
    </div>
  );
}
