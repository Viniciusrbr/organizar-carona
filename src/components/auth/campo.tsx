import type { ComponentProps, ReactNode } from "react";
import { InputSenha } from "@/components/auth/input-senha";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type CampoProps = Omit<ComponentProps<"input">, "id"> & {
  name: string;
  label: string;
  erro?: string;
  ajuda?: ReactNode;
};

export function Campo({ name, label, erro, ajuda, ...props }: CampoProps) {
  const id = `campo-${name}`;
  const idAjuda = ajuda ? `${id}-ajuda` : undefined;
  const idErro = erro ? `${id}-erro` : undefined;
  // Senhas ganham o botão de mostrar/ocultar.
  const Controle = props.type === "password" ? InputSenha : Input;

  return (
    <div className="grid gap-2">
      <Label htmlFor={id}>{label}</Label>
      <Controle
        id={id}
        name={name}
        aria-invalid={erro ? true : undefined}
        aria-describedby={
          [idAjuda, idErro].filter(Boolean).join(" ") || undefined
        }
        className="h-11 text-base"
        {...props}
      />
      {ajuda && (
        <p id={idAjuda} className="text-sm text-muted-foreground">
          {ajuda}
        </p>
      )}
      {erro && (
        <p
          id={idErro}
          className="flex items-center gap-1.5 text-sm font-medium text-destructive"
        >
          {erro}
        </p>
      )}
    </div>
  );
}
