import { Fragment } from "react";

export function BrandText({ name }: { name: string }) {
  const parts = name.split(/(?<=,)/u);
  return parts.map((part, index) => <Fragment key={index}>{index > 0 && <wbr />}{part}</Fragment>);
}
