import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Pencil, Plus, Trash2 } from "lucide-react";
import toast from "react-hot-toast";

import Panel from "../../components/dashboard/Panel";
import { useBusiness } from "../../components/dashboard/useBusiness";
import FormField from "../../components/forms/FormField";
import Toggle from "../../components/forms/Toggle";
import { inputClass, primaryButton, secondaryButton } from "../../components/forms/styles";
import {
  createMenuItem,
  deleteMenuItem,
  getMenu,
  updateMenuItem,
} from "../../api/owner";
import { MENU_CATEGORIES } from "../../constants/business";
import { flattenErrors } from "../../utils/auth";

const EMPTY_ITEM = {
  name: "",
  category: "FOOD",
  price: "",
  description: "",
  is_available: true,
};

const peso = (value) =>
  `₱${Number(value).toLocaleString("en-PH", { minimumFractionDigits: 2 })}`;

function ItemForm({ initial, saving, onSave, onCancel }) {
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState({});

  const set = (key) => (event) =>
    setValues((current) => ({ ...current, [key]: event.target.value }));

  function handleSubmit(event) {
    event.preventDefault();

    const next = {};
    if (!values.name.trim()) next.name = "Enter the item name.";
    if (values.price === "" || Number(values.price) < 0 || Number.isNaN(Number(values.price))) {
      next.price = "Enter a price of 0 or more.";
    }
    setErrors(next);
    if (Object.keys(next).length) return;

    onSave({
      name: values.name.trim(),
      category: values.category,
      price: Number(values.price).toFixed(2),
      description: values.description.trim(),
      is_available: values.is_available,
    });
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField id="item-name" label="Item name" error={errors.name}>
          <input
            id="item-name"
            value={values.name}
            onChange={set("name")}
            placeholder="e.g. Iced spanish latte"
            className={inputClass(Boolean(errors.name))}
          />
        </FormField>

        <FormField id="item-category" label="Category">
          <select
            id="item-category"
            value={values.category}
            onChange={set("category")}
            className={inputClass()}
          >
            {MENU_CATEGORIES.map((category) => (
              <option key={category.value} value={category.value}>
                {category.label}
              </option>
            ))}
          </select>
        </FormField>

        <FormField id="item-price" label="Price (₱)" error={errors.price}>
          <input
            id="item-price"
            type="number"
            min="0"
            step="0.01"
            inputMode="decimal"
            value={values.price}
            onChange={set("price")}
            placeholder="0.00"
            className={inputClass(Boolean(errors.price))}
          />
        </FormField>

        <div className="flex items-end pb-1">
          <label className="flex items-center gap-3 text-sm text-text-dark">
            <Toggle
              checked={values.is_available}
              onChange={(checked) =>
                setValues((current) => ({ ...current, is_available: checked }))
              }
              label="Available"
            />
            Available today
          </label>
        </div>
      </div>

      <FormField id="item-description" label="Description (optional)">
        <textarea
          id="item-description"
          rows={2}
          value={values.description}
          onChange={set("description")}
          placeholder="Ingredients, size, what makes it good"
          className={`${inputClass()} resize-y`}
        />
      </FormField>

      <div className="flex gap-3">
        <button type="submit" disabled={saving} className={primaryButton}>
          {saving ? "Saving…" : "Save item"}
        </button>
        <button type="button" onClick={onCancel} disabled={saving} className={secondaryButton}>
          Cancel
        </button>
      </div>
    </form>
  );
}

function MenuTab() {
  const { business } = useBusiness();
  const queryClient = useQueryClient();

  const [editing, setEditing] = useState(null);

  const menu = useQuery({
    queryKey: ["menu", business.id],
    queryFn: () => getMenu(business.id),
  });

  function refresh() {
    queryClient.invalidateQueries({ queryKey: ["menu", business.id] });
    queryClient.invalidateQueries({ queryKey: ["my-businesses"] }); // item count
  }

  const onError = (error) =>
    toast.error(flattenErrors(error.response?.data)[0] || "Something went wrong. Try again.");

  const save = useMutation({
    mutationFn: (payload) =>
      editing === "new"
        ? createMenuItem(business.id, payload)
        : updateMenuItem(editing.id, payload),
    onSuccess: () => {
      toast.success(editing === "new" ? "Item added." : "Item updated.");
      setEditing(null);
      refresh();
    },
    onError,
  });

  const toggleAvailability = useMutation({
    mutationFn: (item) => updateMenuItem(item.id, { is_available: !item.is_available }),
    onSuccess: refresh,
    onError,
  });

  const remove = useMutation({
    mutationFn: (item) => deleteMenuItem(item.id),
    onSuccess: () => {
      toast.success("Item deleted.");
      refresh();
    },
    onError,
  });

  const items = menu.data ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-text-dark sm:text-3xl">Menu</h1>
          <p className="mt-1 text-text-secondary">
            {business.status === "APPROVED"
              ? "Visitors see this on your public page."
              : "Prepare your menu now. It becomes public when your listing goes live."}
          </p>
        </div>

        {editing === null && (
          <button type="button" onClick={() => setEditing("new")} className={primaryButton}>
            <Plus size={16} aria-hidden="true" />
            Add item
          </button>
        )}
      </div>

      {editing !== null && (
        <Panel title={editing === "new" ? "New menu item" : `Edit ${editing.name}`}>
          <ItemForm
            key={editing === "new" ? "new" : editing.id}
            initial={
              editing === "new"
                ? EMPTY_ITEM
                : {
                    name: editing.name,
                    category: editing.category,
                    price: editing.price,
                    description: editing.description,
                    is_available: editing.is_available,
                  }
            }
            saving={save.isPending}
            onSave={(payload) => save.mutate(payload)}
            onCancel={() => setEditing(null)}
          />
        </Panel>
      )}

      {menu.isLoading && <p className="text-text-secondary">Loading menu…</p>}

      {menu.isError && (
        <p role="alert" className="text-error">
          Couldn’t load your menu.{" "}
          <button type="button" onClick={() => menu.refetch()} className="font-medium underline">
            Try again
          </button>
        </p>
      )}

      {menu.isSuccess && items.length === 0 && editing === null && (
        <div className="rounded-2xl border border-dashed border-accent/50 bg-surface px-6 py-14 text-center">
          <h2 className="font-display text-lg font-bold text-text-dark">No menu items yet</h2>
          <p className="mx-auto mt-1 max-w-sm text-sm text-text-secondary">
            Start with your best sellers. Visitors love knowing what to order.
          </p>
          <button type="button" onClick={() => setEditing("new")} className={`${primaryButton} mt-5`}>
            <Plus size={16} aria-hidden="true" />
            Add your first item
          </button>
        </div>
      )}

      {MENU_CATEGORIES.map((category) => {
        const group = items.filter((item) => item.category === category.value);
        if (group.length === 0) return null;

        return (
          <Panel key={category.value} title={category.label} description={`${group.length} item${group.length > 1 ? "s" : ""}`}>
            <ul className="divide-y divide-border">
              {group.map((item) => (
                <li key={item.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3.5">
                  <div className="min-w-0 flex-1 basis-48">
                    <p className={`font-medium ${item.is_available ? "text-text-dark" : "text-text-secondary line-through"}`}>
                      {item.name}
                    </p>
                    {item.description && (
                      <p className="mt-0.5 line-clamp-1 text-sm text-text-secondary">
                        {item.description}
                      </p>
                    )}
                  </div>

                  <span className="font-medium text-text-dark">{peso(item.price)}</span>

                  <div className="flex items-center gap-3">
                    <Toggle
                      checked={item.is_available}
                      onChange={() => toggleAvailability.mutate(item)}
                      label={`${item.name} available`}
                    />
                    <button
                      type="button"
                      onClick={() => setEditing(item)}
                      aria-label={`Edit ${item.name}`}
                      className="rounded-lg p-2 text-text-secondary transition hover:bg-background hover:text-text-dark"
                    >
                      <Pencil size={16} />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (window.confirm(`Delete “${item.name}”?`)) remove.mutate(item);
                      }}
                      aria-label={`Delete ${item.name}`}
                      className="rounded-lg p-2 text-text-secondary transition hover:bg-error/10 hover:text-error"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </Panel>
        );
      })}
    </div>
  );
}

export default MenuTab;
