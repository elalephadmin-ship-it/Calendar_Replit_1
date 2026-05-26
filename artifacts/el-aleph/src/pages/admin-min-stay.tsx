import { useState } from "react";
import { useListMinStayRules, useCreateMinStayRule, useDeleteMinStayRule, getListMinStayRulesQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { format } from "date-fns";
import { useToast } from "@/hooks/use-toast";

export function AdminMinStay() {
  const { data: rules = [], isLoading } = useListMinStayRules({ query: { queryKey: getListMinStayRulesQueryKey() } });
  const createRule = useCreateMinStayRule();
  const deleteRule = useDeleteMinStayRule();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [form, setForm] = useState({ minNights: 3, startDate: "", endDate: "", label: "" });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createRule.mutate({ data: form }, {
      onSuccess: () => {
        toast({ title: "Rule created" });
        setForm({ minNights: 3, startDate: "", endDate: "", label: "" });
        queryClient.invalidateQueries({ queryKey: getListMinStayRulesQueryKey() });
      }
    });
  };

  const handleDelete = (id: number) => {
    deleteRule.mutate({ id }, {
      onSuccess: () => {
        toast({ title: "Rule deleted" });
        queryClient.invalidateQueries({ queryKey: getListMinStayRulesQueryKey() });
      }
    });
  };

  if (isLoading) return <div>Loading rules...</div>;

  return (
    <div className="space-y-8 max-w-4xl mx-auto">
      <h1 className="text-3xl font-serif font-bold text-primary">Minimum Stay Rules</h1>

      <div className="bg-card border border-border p-6 rounded-lg shadow-sm">
        <h2 className="text-xl font-bold mb-4">Add New Rule</h2>
        <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-5 gap-4 items-end">
          <div className="md:col-span-1">
            <label className="text-sm font-medium mb-1 block">Min Nights</label>
            <Input type="number" min={1} required value={form.minNights} onChange={e => setForm({...form, minNights: parseInt(e.target.value)})} />
          </div>
          <div className="md:col-span-1">
            <label className="text-sm font-medium mb-1 block">Start Date</label>
            <Input type="date" required value={form.startDate} onChange={e => setForm({...form, startDate: e.target.value})} />
          </div>
          <div className="md:col-span-1">
            <label className="text-sm font-medium mb-1 block">End Date</label>
            <Input type="date" required value={form.endDate} onChange={e => setForm({...form, endDate: e.target.value})} />
          </div>
          <div className="md:col-span-1">
            <label className="text-sm font-medium mb-1 block">Label (Optional)</label>
            <Input type="text" placeholder="e.g. Holidays" value={form.label} onChange={e => setForm({...form, label: e.target.value})} />
          </div>
          <div className="md:col-span-1">
            <Button type="submit" className="w-full" disabled={createRule.isPending}>Add Rule</Button>
          </div>
        </form>
      </div>

      <div className="bg-card border border-border rounded-lg overflow-hidden shadow-sm">
        <table className="w-full text-sm text-left">
          <thead className="bg-muted text-muted-foreground text-xs uppercase tracking-wider">
            <tr>
              <th className="px-6 py-4 font-medium">Min Nights</th>
              <th className="px-6 py-4 font-medium">Start Date</th>
              <th className="px-6 py-4 font-medium">End Date</th>
              <th className="px-6 py-4 font-medium">Label</th>
              <th className="px-6 py-4 font-medium text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {rules.map(rule => (
              <tr key={rule.id} className="hover:bg-muted/50">
                <td className="px-6 py-4 font-bold">{rule.minNights} nights</td>
                <td className="px-6 py-4">{format(new Date(rule.startDate), "MMM d, yyyy")}</td>
                <td className="px-6 py-4">{format(new Date(rule.endDate), "MMM d, yyyy")}</td>
                <td className="px-6 py-4">{rule.label || '-'}</td>
                <td className="px-6 py-4 text-right">
                  <Button variant="ghost" size="sm" className="text-destructive hover:text-destructive/90 hover:bg-destructive/10" onClick={() => handleDelete(rule.id)} disabled={deleteRule.isPending}>Delete</Button>
                </td>
              </tr>
            ))}
            {rules.length === 0 && (
              <tr>
                <td colSpan={5} className="px-6 py-8 text-center text-muted-foreground">No custom rules. Default is 3 nights.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}