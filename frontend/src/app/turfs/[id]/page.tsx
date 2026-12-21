import TurfDetailsGallery from "@/features/turfs/TurfDetailsGallery";

export default async function TurfDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <TurfDetailsGallery turfId={id} />;
}