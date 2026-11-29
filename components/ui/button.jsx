import { Slot } from "@radix-ui/react-slot";
import { cva } from "class-variance-authority";
import { cn } from "@/lib/utils";
const variants = cva(
  "cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime-300 disabled:pointer-events-none disabled:opacity-50",
  {
    variants: {
      variant: {
        default: "rounded-md bg-lime-300 px-4 py-2 text-neutral-950",
        ghost: "bg-transparent",
      },
    },
    defaultVariants: { variant: "default" },
  },
);
export function Button({ asChild, variant, className, ...props }) {
  const Component = asChild ? Slot : "button";
  return (
    <Component
      data-slot="button"
      className={cn(variants({ variant }), className)}
      {...props}
    />
  );
}
