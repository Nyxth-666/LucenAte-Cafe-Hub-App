import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Pencil, Plus, Trash2, UtensilsCrossed } from "lucide-react";
import toast from "react-hot-toast";

import Panel from "../../components/dashboard/Panel";
import { useBusiness } from "../../components/dashboard/useBusiness";
import FormField from "../../components/forms/FormField";
import Toggle from "../../components/forms/Toggle";
import { inputClass, primaryButton, secondaryButton } from "../../components/forms/styles";
import CategoryNav from "../../components/menu/CategoryNav";
import MenuItemImageField from "../../components/menu/MenuItemImageField";
import SizesEditor from "../../components/menu/SizesEditor";
import {
  createMenuItem,
  deleteMenuItem,
  getMenu,
  updateMenuItem,
} from "../../api/owner";
import { MENU_CATEGORIES } from "../../constants/business";
import { flattenErrors } from "../../utils/auth";
import { groupByCategory, hasSizes, peso, sizeSummary } from "../../utils/menu";
import { cardImage } from "../../utils/cloudinary";

const EMPTY_ITEM = {
  name: "",
  category: "FOOD",
  price: "",
  description: "",
  is_available: true,
  sizes: [],
  image_url: "",
  image_public_id: "",
};

// What the form starts from when editing an existing item.
const formFromItem = (item) => ({
  name: item.name,
  category: item.category,
  price: hasSizes(item) ? "" : item.price,
  description: item.description,
  is_available: item.is_available,
  sizes: (item.sizes ?? []).map((size) => ({ label: size.label, price: size.price })),
  image_url: item.image_url ?? "",
  image_public_id: item.image_public_id ?? "",
});

function validateItem(values) {
  const errors = {};

  if (!values.name.trim()) errors.name = "Enter the item name.";

  if (values.sizes.length > 0) {
    const labels = values.sizes.map((size) => size.label.trim().toLowerCase());

    if (values.sizes.some((size) => !size.label.trim())) {
      errors.sizes = "Give every size a name.";
    } else if (new Set(labels).size !== labels.length) {
      errors.sizes = "Each size needs a different name.";
    } else if (
      values.sizes.some(
        (size) => size.price === "" || Number.isNaN(Number(size.price)) || Number(size.price) < 0,
      )
    ) {
      errors.sizes = "Enter a price (0 or more) for every size.";
    }
  } else if (
    values.price === "" ||
    Number.isNaN(Number(values.price)) ||
    Number(values.price) < 0
  ) {
    errors.price = "Enter a price of 0 or more.";
  }

  return errors;
}

function payloadFromForm(values) {
  const payload = {
    name: values.name.trim(),
    category: values.category,
    description: values.description.trim(),
    is_available: values.is_available,
    image_url: values.image_url,
    image_public_id: values.image_public_id,
  };

  if (values.sizes.length > 0) {
    payload.sizes = values.sizes.map((size) => ({
      label: size.label.trim(),
      price: Number(size.price).toFixed(2),
    }));
  } else {
    payload.sizes = []; // clears sizes if the item used to have some
    payload.price = Number(values.price).toFixed(2);
  }

  return payload;
}

function ItemForm({ businessId, initial, saving, onSave, onCancel }) {
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState({});

  const set = (key) => (event) =>
    setValues((current) => ({ ...current, [key]: event.target.value }));

  function handleSubmit(event) {
    event.preventDefault();

    const next = validateItem(values);
    setErrors(next);
    if (Object.keys(next).length) return;

    onSave(payloadFromForm(values));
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
      </div>

      <SizesEditor
        sizes={values.sizes}
        error={errors.sizes}
        onChange={(sizes) => setValues((current) => ({ ...current, sizes }))}
      />

      <div className="grid gap-4 sm:grid-cols-2">
        {values.sizes.length === 0 && (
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
        )}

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

      <MenuItemImageField
        businessId={businessId}
        value={values}
        onChange={(photo) => setValues((current) => ({ ...current, ...photo }))}
      />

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

  // editing: null (closed) | "new" | an item object
  const [editing, setEditing] = useState(null);
  const [activeCategory, setActiveCategory] = useState("");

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
  const groups = groupByCategory(items, MENU_CATEGORIES);
  // If the chosen category emptied out (e.g. its last item was deleted), show all.
  const shown = groups.some((group) => group.value === activeCategory)
    ? groups.filter((group) => group.value === activeCategory)
    : groups;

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
            businessId={business.id}
            initial={editing === "new" ? EMPTY_ITEM : formFromItem(editing)}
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
          <UtensilsCrossed size={30} className="mx-auto text-accent" aria-hidden="true" />
          <h2 className="mt-3 font-display text-lg font-bold text-text-dark">No menu items yet</h2>
          <p className="mx-auto mt-1 max-w-sm text-sm text-text-secondary">
            Start with your best sellers. Visitors love knowing what to order.
          </p>
          <button type="button" onClick={() => setEditing("new")} className={`${primaryButton} mt-5`}>
            <Plus size={16} aria-hidden="true" />
            Add your first item
          </button>
        </div>
      )}

      <CategoryNav
        groups={groups}
        total={items.length}
        active={shown.length === groups.length ? "" : activeCategory}
        onChange={setActiveCategory}
      />

      {shown.map((group) => (
        <Panel
          key={group.value}
          title={group.label}
          description={`${group.items.length} item${group.items.length > 1 ? "s" : ""}`}
        >
          <ul className="divide-y divide-border">
            {group.items.map((item) => (
              <li key={item.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3.5">
                {item.image_url && (
                  <img
                    src={cardImage(item.image_url, 160)}
                    alt=""
                    loading="lazy"
                    className="h-14 w-14 shrink-0 rounded-lg border border-border object-cover"
                  />
                )}

                <div className="min-w-0 flex-1 basis-48">
                  <p className={`font-medium ${item.is_available ? "text-text-dark" : "text-text-secondary line-through"}`}>
                    {item.name}
                  </p>
                  {item.description && (
                    <p className="mt-0.5 line-clamp-1 text-sm text-text-secondary">{item.description}</p>
                  )}
                  {hasSizes(item) && (
                    <p className="mt-0.5 text-sm text-text-secondary">{sizeSummary(item)}</p>
                  )}
                </div>

                <span className="font-medium text-text-dark">
                  {hasSizes(item) ? `from ${peso(item.price)}` : peso(item.price)}
                </span>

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
      ))}
    </div>
  );
}

export default MenuTab;
