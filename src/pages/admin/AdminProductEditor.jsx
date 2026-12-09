import { ArrowLeft, ExternalLink, SearchX } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router';
import { AdminPageHeader, EmptyState, Panel } from '../../componentscopy/admin/AdminUI';
import ProductForm from '../../componentscopy/admin/ProductForm';
import { adminButton } from '../../componentscopy/admin/adminStyles';
import { BRAND } from '../../data/siteConfig';
import { useShop } from '../../hooks/useShop';
import { getSku, productToForm } from '../../utils/adminProducts';
import { getProductPath } from '../../utils/product';

/** Routes: /admin/products/new and /admin/products/:productId/edit */
export default function AdminProductEditor() {
  const { productId } = useParams();
  const navigate = useNavigate();
  const { products, nextProductId, addProduct, updateProduct } = useShop();

  const isNew = !productId;
  const product = isNew ? null : products.find((item) => item.id === Number(productId));

  if (!isNew && !product) {
    return (
      <Panel>
        <EmptyState icon={SearchX} title="Product not found" text="It may have been deleted.">
          <Link to="/admin/products" className={adminButton.secondary}>
            Back to products
          </Link>
        </EmptyState>
      </Panel>
    );
  }

  // Saved on the server; if it fails, ProductForm shows the reason and nothing changes.
  // New products get today's date and go last in "Best selling" (set by the server).
  const handleSubmit = async (details) => {
    if (isNew) {
      const created = await addProduct(details);
      navigate('/admin/products', { state: { flash: `“${created.name}” was added to the shop.` } });
    } else {
      const saved = await updateProduct(product.id, details);
      navigate('/admin/products', { state: { flash: `“${saved.name}” was saved.` } });
    }
  };

  return (
    <>
      <title>{`${isNew ? 'Add product' : `Edit ${product.name}`} | ${BRAND.name} Admin`}</title>
      <AdminPageHeader
        title={isNew ? 'Add product' : product.name}
        description={isNew ? 'It appears in the shop as soon as you save it.' : `SKU ${getSku(product)}`}
        actions={
          !isNew && (
            <a href={getProductPath(product)} target="_blank" rel="noreferrer" className={adminButton.secondary}>
              <ExternalLink className="h-4 w-4" />
              View in store
            </a>
          )
        }
      >
        <Link to="/admin/products" className="mb-3 inline-flex items-center gap-1.5 text-[13px] text-muted hover:text-ink">
          <ArrowLeft className="h-4 w-4" />
          All products
        </Link>
      </AdminPageHeader>

      <ProductForm
        key={productId ?? 'new'}
        initialValues={productToForm(product, nextProductId)}
        products={products}
        editingId={product?.id ?? null}
        submitLabel={isNew ? 'Add product' : 'Save changes'}
        onSubmit={handleSubmit}
        onCancel={() => navigate('/admin/products')}
      />
    </>
  );
}