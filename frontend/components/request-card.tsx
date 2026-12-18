import { motion } from "framer-motion";
import Image from "next/image";
import { Bookmark, ArrowUpRight, MapPin } from "lucide-react";
import type { Need } from "@/lib/catalog";
import { Button } from "./ui/button";
import { Modal } from "./modal";
const photos = { Food: "4110251", Clothing: "knits", Education: "notebooks" };
export function RequestCard({
  item,
  saved,
  toggle,
}: {
  item: Need;
  saved: boolean;
  toggle: () => void;
}) {
  const { groupName, title, area, quantity, category, details } = item;
  return (
    <motion.article
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="relative group"
    >
      <Modal
        title={title}
        description={groupName + " · " + area}
        trigger={
          <button className="text-left w-full rounded-2xl">
            <div className="relative aspect-[1.65] overflow-hidden rounded-2xl bg-soft">
              <Image
                unoptimized
                fill
                alt=""
                src={`/${photos[category]}.jpg`}
                className="object-cover group-hover:scale-105 transition duration-500"
              />
              <span className="absolute top-4 left-4 bg-paper rounded-full py-1.5 px-3 font-semibold text-sm">
                {category}
              </span>
            </div>
            <span className="mt-4 flex items-center justify-between font-bold text-[22px] tracking-tight">
              {title}
              <ArrowUpRight />
            </span>
            <span className="text-muted">{groupName}</span>
            <span className="flex items-center gap-1 text-sm mt-2">
              <MapPin size={16} />
              {area} · {quantity}
            </span>
          </button>
        }
      >
        <strong>{quantity} requested</strong>
        <p className="my-4">{details}</p>
        <p className="text-sm text-muted">
          Sample request · No donations are collected.
        </p>
      </Modal>
      <Button
        variant="ghost"
        className="absolute right-3 top-3 bg-paper"
        aria-pressed={saved}
        aria-label={"Save " + title}
        onClick={toggle}
      >
        <Bookmark fill={saved ? "currentColor" : "none"} />
      </Button>
    </motion.article>
  );
}
