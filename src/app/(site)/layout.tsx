import { CartDrawer } from "@/components/shop/cart-drawer";
import { MobileMenu } from "@/components/shop/mobile-menu";
import { SearchDialog } from "@/components/shop/search-dialog";
import { ShopProvider } from "@/components/shop/shop-provider";
import { loadCatalogue } from "@/lib/data";

export default async function SiteLayout({ children }: LayoutProps<"/">) {
  return (
    <ShopProvider initialCatalogue={await loadCatalogue()}>
      {children}
      <CartDrawer />
      <SearchDialog />
      <MobileMenu />
    </ShopProvider>
  );
}
