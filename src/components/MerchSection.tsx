import SafeImage from "@/components/SafeImage";
import Reveal from "@/components/Reveal";
import SectionHead from "@/components/SectionHead";
import { SHOP_URL } from "@/lib/site";

type ShopProduct = {
  name: string;
  price: string;
  image: string;
  href: string;
};

const fallbackProducts: ShopProduct[] = [
  {
    name: "Melted Mindz Records T-Shirt",
    price: "$30.00",
    image: `${SHOP_URL}/products/melted-mindz-tee.jpg`,
    href: `${SHOP_URL}/products/melted-mindz-t-shirt`,
  },
  {
    name: "Melted Mindz Records Hoodie",
    price: "$60.00",
    image: `${SHOP_URL}/products/melted-mindz-hoodie.jpg`,
    href: `${SHOP_URL}/products/melted-mindz-hoodie`,
  },
  {
    name: "Melted Mindz Records Sweatshirt",
    price: "$45.00",
    image: `${SHOP_URL}/products/melted-mindz-sweatshirt.jpg`,
    href: `${SHOP_URL}/products/melted-mindz-sweatshirt`,
  },
];

async function getShopProducts(): Promise<ShopProduct[]> {
  try {
    const response = await fetch(`${SHOP_URL}/api/printful/products`, {
      next: { revalidate: 300 },
    });
    if (!response.ok) return fallbackProducts;
    const data = await response.json();
    if (!Array.isArray(data.products) || data.products.length === 0) return fallbackProducts;

    const products = data.products
      .map((product: Record<string, unknown>) => {
        const variants = Array.isArray(product.variants) ? product.variants : [];
        const firstVariant = variants.find(
          (variant) => variant && typeof variant === "object" && (variant as Record<string, unknown>).available !== false,
        ) as Record<string, unknown> | undefined;
        const slug = typeof product.slug === "string" ? product.slug : "";
        const fallback = fallbackProducts.find((item) => item.href.endsWith(slug));
        return {
          name: typeof product.name === "string" ? product.name : fallback?.name ?? "Melted Mindz Merchandise",
          price: firstVariant?.retailPrice ? `$${Number(firstVariant.retailPrice).toFixed(2)}` : fallback?.price ?? "",
          image: fallback?.image ?? (typeof product.thumbnail === "string" ? product.thumbnail : ""),
          href: typeof product.url === "string" ? product.url : fallback?.href ?? SHOP_URL,
        };
      })
      .filter((product: ShopProduct) => product.image && product.href);

    return products.length ? products.slice(0, 3) : fallbackProducts;
  } catch {
    return fallbackProducts;
  }
}

export default async function MerchSection({ index }: { index: string }) {
  const products = await getShopProducts();

  return (
    <section aria-labelledby="merch-title" className="border-y border-white/10 bg-black">
      <div className="shell section-pad">
        <SectionHead
          index={index}
          eyebrow="Official merchandise"
          title="Shop"
          id="merch-title"
          link={{ href: SHOP_URL, label: "Visit the shop" }}
        />
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
          {products.map((product, productIndex) => (
            <Reveal key={product.href} delay={productIndex * 100}>
              <a href={product.href} className="group block">
                <span className="card-lift relative block aspect-square overflow-hidden bg-zinc-900 ring-1 ring-white/10 transition group-hover:ring-white/40 group-focus-visible:ring-2 group-focus-visible:ring-white">
                  <SafeImage
                    src={product.image}
                    alt={product.name}
                    fallbackTitle={product.name}
                    fallbackSubtitle="Official merchandise"
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                    className="card-img object-cover transition duration-700 group-hover:scale-105"
                  />
                  <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-1.5 origin-left scale-x-0 bg-molten transition-transform duration-500 group-hover:scale-x-100" />
                </span>
                <span className="mt-5 flex items-start justify-between gap-4">
                  <span className="text-lg font-bold uppercase leading-tight text-white">{product.name}</span>
                  {product.price ? <span className="shrink-0 text-white/70">{product.price}</span> : null}
                </span>
                <span className="caps mt-4 inline-block text-[12px] text-white/70 underline underline-offset-4 group-hover:text-white">
                  View product →
                </span>
              </a>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
