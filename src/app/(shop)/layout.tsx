import ShopLayout from '@/features/storefront/presentation/layouts/shop-layout';

export default function Layout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <ShopLayout>{children}</ShopLayout>;
}
