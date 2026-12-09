import { SearchX } from 'lucide-react';
import { Link } from 'react-router';
import { EmptyState, Panel } from '../../componentscopy/admin/AdminUI';
import { adminButton } from '../../componentscopy/admin/adminStyles';

/** Route: any unknown /admin/… address */
export default function AdminNotFound() {
  return (
    <Panel>
      <title>Page not found | Admin</title>
      <EmptyState icon={SearchX} title="Page not found" text="This admin page doesn’t exist (yet).">
        <Link to="/admin" className={adminButton.secondary}>
          Back to dashboard
        </Link>
      </EmptyState>
    </Panel>
  );
}