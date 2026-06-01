import { useListUsers, getListUsersQueryKey } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n";

export function AdminUsers() {
  const { t } = useI18n();
  const { data: users = [], isLoading } = useListUsers({ query: { queryKey: getListUsersQueryKey() } });

  if (isLoading) return <div>{t("common.loading")}</div>;

  return (
    <div className="space-y-8">
      <h1 className="text-3xl font-serif font-bold text-primary">{t("admin.users.title")}</h1>
      
      <div className="bg-card border border-border rounded-lg overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-muted text-muted-foreground text-xs uppercase tracking-wider">
              <tr>
                <th className="px-6 py-4 font-medium">{t("admin.users.name")}</th>
                <th className="px-6 py-4 font-medium">{t("admin.users.email")}</th>
                <th className="px-6 py-4 font-medium">{t("admin.users.phone")}</th>
                <th className="px-6 py-4 font-medium">{t("admin.users.location")}</th>
                <th className="px-6 py-4 font-medium text-right">{t("admin.users.actions")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {users.map(user => (
                <tr key={user.id} className="hover:bg-muted/50 transition-colors">
                  <td className="px-6 py-4 font-medium text-foreground">
                    {user.firstName} {user.lastName}
                  </td>
                  <td className="px-6 py-4">{user.email}</td>
                  <td className="px-6 py-4">{user.phone || '-'}</td>
                  <td className="px-6 py-4">{user.city ? `${user.city}, ${user.country}` : '-'}</td>
                  <td className="px-6 py-4 text-right">
                    <Button variant="ghost" size="sm" onClick={() => window.print()}>{t("admin.users.print")}</Button>
                  </td>
                </tr>
              ))}
              {users.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-6 py-8 text-center text-muted-foreground">{t("admin.users.noUsers")}</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
