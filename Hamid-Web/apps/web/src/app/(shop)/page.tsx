import { Suspense } from "react";
import Hero from "@/sections/Hero";
import HeritageStory from "@/sections/HeritageStory";
import StoreProductsByCategory from "@/sections/StoreProductsByCategory";
import Categories from "@/sections/Categories";
import BestSellers from "@/sections/BestSellers";
import Locations from "@/sections/Locations";

export default async function Home() {
  return (
    <>
      <Suspense fallback={<div className="aspect-[3/2] sm:aspect-[600/311] xl:aspect-auto xl:h-[600px]" />}>
        <Hero />
      </Suspense>
      <Suspense fallback={null}>
        <BestSellers />
      </Suspense>
      <Suspense fallback={null}>
        <StoreProductsByCategory />
      </Suspense>
      <Categories />
      <HeritageStory />
      <Suspense fallback={null}>
        <Locations />
      </Suspense>
    </>
  );
}
