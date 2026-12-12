import React from 'react';
import { useChromeVariant } from '../../hooks/useChromeVariant';
import { PAGE_HEADER_VARIANTS } from './variants/pageHeaderVariants';

/**
 * Unified editorial header plaque shared across Beranda Brankas, Catatan Link,
 * and Admin User Management — rotating across 5 architectural editions every 5 server minutes.
 */
export default function PageHeader({
  title,
  description,
  count = null,
  countLabel = '',
  isRefreshing = false,
  rightSlot = null,
}) {
  const { variantId } = useChromeVariant();
  const Variant = PAGE_HEADER_VARIANTS[variantId] || PAGE_HEADER_VARIANTS.atelier;

  return (
    <Variant
      title={title}
      description={description}
      count={count}
      countLabel={countLabel}
      isRefreshing={isRefreshing}
      rightSlot={rightSlot}
    />
  );
}
