import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { RichText } from "@/components/shared/rich-text";
import { TextPage, TextPageSkeleton } from "@/components/shared/text-page";
import { getPolicy, getPolicyLinks } from "@/lib/catalog/policies";

export async function generateStaticParams() {
  const policies = await getPolicyLinks();
  return policies.map(({ handle }) => ({ handle }));
}

export async function generateMetadata(
  props: PageProps<"/policies/[handle]">,
): Promise<Metadata> {
  const { handle } = await props.params;
  const policy = await getPolicy(handle);
  return { title: policy?.title ?? "Policy not found" };
}

export default function PolicyPage(props: PageProps<"/policies/[handle]">) {
  return (
    <div className="container-page flex-1 py-10 lg:py-14">
      <Suspense fallback={<TextPageSkeleton />}>
        <PolicyContent params={props.params} />
      </Suspense>
    </div>
  );
}

async function PolicyContent({
  params,
}: Pick<PageProps<"/policies/[handle]">, "params">) {
  const { handle } = await params;
  const policy = await getPolicy(handle);
  if (!policy) notFound();

  return (
    <TextPage title={policy.title}>
      <RichText html={policy.body} />
    </TextPage>
  );
}
