"use client";
import { useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Images,
  ArrowUpRight,
  MapPin,
  Clock,
} from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import { categories, date, imageUrl, type Listing } from "@/lib/donations";
import { Button } from "../ui/button";
import { Badge, Card } from "../ui/surfaces";
import { Modal } from "../modal";

function Gallery({ item, small = false }: { item: Listing; small?: boolean }) {
  const ids = item.photos.split(",").filter(Boolean);
  const [photo, select] = useState(0);
  const reduced = useReducedMotion();
  const Icon = categories[item.category].icon;
  return (
    <span className="block relative overflow-hidden aspect-[1.54] rounded-card bg-soft">
      {ids.length ? (
        <motion.img
          key={ids[photo]}
          initial={reduced ? false : { opacity: 0.55 }}
          animate={{ opacity: 1 }}
          alt={small ? "" : item.title + " photo " + (photo + 1)}
          src={imageUrl(ids[photo])}
          className={
            "size-full object-cover transition duration-500 " +
            (small ? "group-hover:scale-105" : "")
          }
        />
      ) : (
        <span className="grid place-items-center h-full text-primary">
          <Icon size={75} strokeWidth={1.2} />
        </span>
      )}
      {small && (
        <Badge className="absolute left-3 top-3">{item.category}</Badge>
      )}
      {ids.length > 1 &&
        (small ? (
          <Badge className="absolute right-3 bottom-3">
            <Images size={15} />
            {ids.length}
          </Badge>
        ) : (
          <span className="absolute inset-x-3 bottom-3 flex justify-between items-center">
            <Button
              variant="ghost"
              className="bg-paper"
              aria-label="Previous image"
              onClick={() => select((photo + ids.length - 1) % ids.length)}
            >
              <ChevronLeft />
            </Button>
            <span
              role="status"
              className="bg-black/80 text-white text-sm px-3 py-1 rounded-full"
            >
              {photo + 1} / {ids.length}
            </span>
            <Button
              variant="ghost"
              className="bg-paper"
              aria-label="Next image"
              onClick={() => select((photo + 1) % ids.length)}
            >
              <ChevronRight />
            </Button>
          </span>
        ))}
    </span>
  );
}
export function Details({ item }: { item: Listing }) {
  return (
    <div className="space-y-4 break-words">
      <Gallery key={item.photos} item={item} />
      <p className="text-lg font-semibold">
        {item.quantity - item.distributed} of {item.quantity} {item.unit}{" "}
        remaining
      </p>
      <p>{item.description}</p>
      <dl className="grid gap-3 text-sm">
        {[
          [categories[item.category].label, item.detail],
          ["Pickup area", item.area],
          [
            "Collection",
            item.partial ? "Partial pickup available" : "Collect together",
          ],
          ...(item.prepared ? [["Prepared", date(item.prepared)]] : []),
          ["Pickup opens", date(item.available)],
          ["Pickup closes", date(item.pickup_end)],
          ["Expires", date(item.expiry)],
        ].map(([k, v]) => (
          <div key={k} className="border-t border-line pt-2">
            <dt className="font-bold">{k}</dt>
            <dd className="text-muted">{v}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
export function ListingCard({ item, mine }: { item: Listing; mine: boolean }) {
  const content = (
    <>
      <Gallery small item={item} />
      <span className="flex mt-4 items-start gap-2 justify-between text-card font-bold tracking-tight">
        <span className="break-words min-w-0">{item.title}</span>
        <ArrowUpRight className="shrink-0" />
      </span>
      <span className="text-primary font-semibold">
        {mine
          ? item.status +
            " · " +
            item.distributed +
            " / " +
            item.quantity +
            " " +
            item.unit +
            " given"
          : item.quantity -
            item.distributed +
            " " +
            item.unit +
            (item.partial ? " · Split pickup" : "")}
      </span>
      <span className="flex items-center gap-2 mt-2 text-muted text-sm">
        <MapPin className="shrink-0" size={16} />
        <span className="min-w-0 break-words">{item.area}</span>
      </span>
      <span className="flex items-center gap-2 mt-1 text-muted text-sm">
        <Clock size={16} />
        {item.status === "ACTIVE" && new Date(item.available) > new Date()
          ? "Opens " + date(item.available)
          : (item.status === "ACTIVE" ? "Until " : "Pickup end ") +
            date(item.pickup_end)}
      </span>
    </>
  );
  return (
    <Card className="min-w-0">
      {mine ? (
        <a className="block" href={"/donations/manage/" + item.id}>
          {content}
        </a>
      ) : (
        <Modal
          trigger={<button className="w-full text-left">{content}</button>}
          title={item.title}
          description={item.category + " · " + item.area}
        >
          <Details item={item} />
          <p className="text-muted border-t border-line pt-4 mt-5 text-sm">
            Exact pickup details are private. This listing is available for
            discovery only.
          </p>
        </Modal>
      )}
    </Card>
  );
}
