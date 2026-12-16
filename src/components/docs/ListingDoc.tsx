"use client";

import { MapPin, Search, Star, Store } from "lucide-react";
import { useState } from "react";
import { useMohar } from "@/lib/store";
import type { MarketplaceListing, Workspace } from "@/lib/types";
import { downloadText, inr, slug } from "@/lib/utils";
import { Badge, Disclaimer, Field, inputCls } from "../ui";
import { DocFrame } from "./DocFrame";

export function listingToText(l: MarketplaceListing) {
  return [
    `MARKETPLACE LISTING — AI-prepared draft (review before uploading)`,
    ``,
    `Title: ${l.title}`,
    `Brand: ${l.brand}`,
    `Product: ${l.productName}`,
    `Category: ${l.category}`,
    `Pack size: ${l.packSize}`,
    `Price (MRP): ${inr(l.price)}`,
    `Seller location: ${l.sellerLocation}`,
    ``,
    `Description:`,
    l.description,
    ``,
    `Key points:`,
    ...l.bullets.map((b) => `- ${b}`),
    ``,
    `Ingredients: ${l.ingredients.join(", ") || "To be confirmed by the maker"}`,
    `Search keywords: ${l.keywords.join(", ")}`,
    `Target marketplaces: ${l.targetMarketplaces.join(", ")}`,
    ``,
    `Not submitted to any marketplace. Upload it yourself after approval.`,
  ].join("\n");
}

function jarFor(name: string) {
  if (/nimbu|lemon/i.test(name)) return "/img/jar-nimbu.png";
  if (/mirchi|chilli/i.test(name)) return "/img/jar-mirchi.png";
  return "/img/jar-aam.png";
}

export function ListingDoc({ w }: { w: Workspace }) {
  const { saveDoc, approve, reopen } = useMohar();
  const d = w.deliverables.listing;
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<MarketplaceListing | null>(null);
  if (!d.data) return null;
  const l = editing && draft ? draft : d.data;
  const set = <K extends keyof MarketplaceListing>(k: K, v: MarketplaceListing[K]) => setDraft((x) => (x ? { ...x, [k]: v } : x));

  return (
    <DocFrame
      docKey="listing"
      d={d}
      editing={editing}
      onEdit={() => { setDraft(structuredClone(d.data!)); setEditing(true); }}
      onCancel={() => setEditing(false)}
      onSave={() => {
        if (!draft) return;
        if (!draft.title.trim() || !(draft.price > 0)) return;
        saveDoc("listing", { ...draft, price: Math.round(draft.price) });
        setEditing(false);
      }}
      onApprove={() => approve("listing")}
      onReopen={() => reopen("listing")}
      onDownload={() => downloadText(`${slug(l.brand)}-listing.txt`, listingToText(l))}
    >
      {editing && draft ? (
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Product title" className="md:col-span-2">
            <input className={inputCls} value={draft.title} onChange={(e) => set("title", e.target.value)} maxLength={200} />
            {!draft.title.trim() && <span className="text-xs text-red">Title is required</span>}
          </Field>
          <Field label="Brand"><input className={inputCls} value={draft.brand} onChange={(e) => set("brand", e.target.value)} /></Field>
          <Field label="Product name"><input className={inputCls} value={draft.productName} onChange={(e) => set("productName", e.target.value)} /></Field>
          <Field label="Price (₹)" hint="Synced with your price sheet until you approve the listing">
            <input type="number" min={1} className={inputCls} value={draft.price} onChange={(e) => set("price", Number(e.target.value))} />
            {!(draft.price > 0) && <span className="text-xs text-red">Enter a price above ₹0</span>}
          </Field>
          <Field label="Pack size"><input className={inputCls} value={draft.packSize} onChange={(e) => set("packSize", e.target.value)} /></Field>
          <Field label="Category"><input className={inputCls} value={draft.category} onChange={(e) => set("category", e.target.value)} /></Field>
          <Field label="Seller location"><input className={inputCls} value={draft.sellerLocation} onChange={(e) => set("sellerLocation", e.target.value)} /></Field>
          <Field label="Description" className="md:col-span-2">
            <textarea className={`${inputCls} min-h-28`} value={draft.description} onChange={(e) => set("description", e.target.value)} maxLength={1200} />
          </Field>
          <Field label="Key points (one per line)" className="md:col-span-2">
            <textarea className={`${inputCls} min-h-24`} value={draft.bullets.join("\n")} onChange={(e) => set("bullets", e.target.value.split("\n"))} />
          </Field>
          <Field label="Ingredients (comma separated)" className="md:col-span-2">
            <input className={inputCls} value={draft.ingredients.join(", ")} onChange={(e) => set("ingredients", e.target.value.split(",").map((s) => s.trim()).filter(Boolean))} />
          </Field>
          <Field label="Search keywords (comma separated)" className="md:col-span-2">
            <input className={inputCls} value={draft.keywords.join(", ")} onChange={(e) => set("keywords", e.target.value.split(",").map((s) => s.trim()).filter(Boolean))} />
          </Field>
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-[260px_1fr]">
          <div className="rounded-3xl bg-gradient-to-b from-cream to-beige p-6">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={jarFor(l.productName)} alt={`${l.productName} jar illustration`} className="mx-auto h-48 w-auto drop-shadow-lg" />
            <p className="mt-3 text-center text-xs text-brown-soft">Illustration. Real product photos needed before upload.</p>
          </div>
          <div>
            <div className="text-sm font-semibold text-green">{l.brand}</div>
            <h3 className="mt-0.5 text-xl leading-snug font-semibold">{l.title}</h3>
            <div className="mt-1 flex items-center gap-1 text-sm text-brown-soft">
              {[0, 1, 2, 3, 4].map((i) => <Star key={i} size={14} className="text-sand" fill="currentColor" />)}
              <span className="ml-1">No reviews yet — new listing</span>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="font-display text-3xl font-semibold">{inr(l.price)}</span>
              <span className="text-sm text-brown-soft">MRP incl. taxes · {l.packSize}</span>
            </div>
            <p className="mt-4 leading-relaxed">{l.description}</p>
            <ul className="mt-3 list-disc space-y-1 pl-5 text-[15px]">
              {l.bullets.filter(Boolean).map((b) => <li key={b}>{b}</li>)}
            </ul>
            <dl className="mt-5 grid gap-3 rounded-2xl bg-cream p-4 text-sm sm:grid-cols-2">
              <div><dt className="font-bold text-brown-soft">Category</dt><dd>{l.category}</dd></div>
              <div><dt className="font-bold text-brown-soft">Seller location</dt><dd className="flex items-center gap-1"><MapPin size={14} />{l.sellerLocation}</dd></div>
              <div className="sm:col-span-2"><dt className="font-bold text-brown-soft">Ingredients</dt><dd>{l.ingredients.join(", ") || "To be confirmed"}</dd></div>
            </dl>
            <div className="mt-4">
              <div className="mb-1.5 flex items-center gap-1.5 text-sm font-bold"><Search size={15} /> Suggested search keywords</div>
              <div className="flex flex-wrap gap-1.5">{l.keywords.map((k) => <Badge key={k}>{k}</Badge>)}</div>
            </div>
            <div className="mt-4">
              <div className="mb-1.5 flex items-center gap-1.5 text-sm font-bold"><Store size={15} /> Target marketplaces</div>
              <div className="flex flex-wrap gap-1.5">{l.targetMarketplaces.map((k) => <Badge key={k} tone="green">{k}</Badge>)}</div>
            </div>
          </div>
          <Disclaimer className="md:col-span-2">
            This listing has <b>not</b> been submitted to any marketplace. After approval, you (or a Mohar Saathi sitting with you) upload it in the platform&apos;s seller portal. The platform decides whether to accept it.
          </Disclaimer>
        </div>
      )}
    </DocFrame>
  );
}
