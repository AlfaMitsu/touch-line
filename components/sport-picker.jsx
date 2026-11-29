"use client";
import { useRouter } from "next/navigation";
import { sportGroups } from "@/lib/sports/catalog.mjs";
export function SportPicker({ value = "football" }) {
  const router = useRouter();
  return (
    <label className="sport-picker">
      <span>Sport or game</span>
      <select
        aria-label="Sport or game"
        value={value}
        onChange={(e) =>
          router.push(
            e.target.value === "football" ? "/" : "/sport/" + e.target.value,
          )
        }
      >
        {sportGroups.map(([group, items]) => (
          <optgroup key={group} label={group}>
            {items.map(([id, name]) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </optgroup>
        ))}
      </select>
    </label>
  );
}
