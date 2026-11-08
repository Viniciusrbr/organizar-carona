"use client";

import { cn } from "cn";
import { Eye, EyeOff } from "lucide-react";
import { type ComponentProps, useState } from "react";
import { Input } from "@/components/ui/input";

/** Campo de senha com botão para mostrar/ocultar o que foi digitado. */
export function InputSenha({
  className,
  ...props
}: Omit<ComponentProps<"input">, "type">) {
  const [visivel, setVisivel] = useState(false);
  const Icone = visivel ? EyeOff : Eye;

  return (
    <div className="relative">
      <Input
        {...props}
        type={visivel ? "text" : "password"}
        // espaço para o botão; esconde o "olho" nativo do Edge
        className={cn("pr-12 [&::-ms-reveal]:hidden", className)}
      />
      <button
        type="button"
        onClick={() => setVisivel((v) => !v)}
        aria-label={visivel ? "Ocultar senha" : "Mostrar senha"}
        aria-controls={props.id}
        className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-xl text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <Icone className="size-5" aria-hidden />
      </button>
    </div>
  );
}
