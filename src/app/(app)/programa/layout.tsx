import { PestanasPrograma } from "@/components/pestanas-programa";

export default function LayoutPrograma({ children }: LayoutProps<"/programa">) {
  return (
    <>
      <PestanasPrograma />
      {children}
    </>
  );
}
