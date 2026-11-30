import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Item, ItemContent, ItemTitle } from "@/components/ui/item";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";

export type FieldType = "string" | "number" | "boolean" | "enum";

export interface FieldSchema {
  key: string;
  label?: string;
  type: FieldType;
  /** Allowed values for `enum`. */
  options?: readonly string[];
  /** Value used for new rows / missing fields. */
  default?: unknown;
}

export type ObjectArraySchema =
  | { type: "object"; fields: FieldSchema[] }
  | {
      type: "array";
      /** Object shape of each row. Omit for a scalar array. */
      fields?: FieldSchema[];
      /** Scalar shape when `fields` is omitted. */
      item?: Omit<FieldSchema, "key">;
    };

type ObjectValue = Record<string, unknown>;

const STATUS_OPTIONS = [
  "PRESENT",
  "ABSENT",
  "LEAVE",
  "SICK",
  "LATE",
  "EXCUSED",
];

function isObject(value: unknown): value is ObjectValue {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function typeDefault(type: FieldType): unknown {
  if (type === "boolean") return false;
  if (type === "number") return 0;
  return "";
}

function fieldDefault(field: FieldSchema | Omit<FieldSchema, "key">): unknown {
  return field.default ?? typeDefault(field.type);
}

function InferredField({
  field,
  value,
  onChange,
}: {
  field: string;
  value: unknown;
  onChange: (value: unknown) => void;
}) {
  if (typeof value === "boolean") {
    return (
      <Switch checked={value} onCheckedChange={(checked) => onChange(!!checked)} />
    );
  }

  if (typeof value === "number") {
    return (
      <Input
        type="number"
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        className="h-9 w-24 bg-background"
      />
    );
  }

  if (field === "status" && typeof value === "string") {
    return (
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger className="h-9 w-36 bg-background">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {STATUS_OPTIONS.map((status) => (
            <SelectItem key={status} value={status}>
              {status}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    );
  }

  return (
    <Input
      value={value == null ? "" : String(value)}
      onChange={(event) => onChange(event.target.value)}
      className="h-9 w-44 bg-background"
    />
  );
}

function SchemaField({
  field,
  value,
  onChange,
}: {
  field: FieldSchema;
  value: unknown;
  onChange: (value: unknown) => void;
}) {
  if (field.type === "boolean") {
    return (
      <Switch
        checked={Boolean(value)}
        onCheckedChange={(checked) => onChange(!!checked)}
      />
    );
  }

  if (field.type === "number") {
    return (
      <Input
        type="number"
        value={Number(value ?? 0)}
        onChange={(event) => onChange(Number(event.target.value))}
        className="h-9 w-24 bg-background"
      />
    );
  }

  if (field.type === "enum") {
    const options = field.options ?? [];
    const selected = options.includes(String(value ?? ""))
      ? String(value)
      : "";
    return (
      <Select value={selected} onValueChange={onChange}>
        <SelectTrigger className="h-9 w-36 bg-background">
          <SelectValue placeholder="Select..." />
        </SelectTrigger>
        <SelectContent>
          {options.map((option) => (
            <SelectItem key={option} value={option}>
              {option}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    );
  }

  return (
    <Input
      value={value == null ? "" : String(value)}
      onChange={(event) => onChange(event.target.value)}
      className="h-9 w-44 bg-background"
    />
  );
}

function SchemaFields({
  fields,
  value,
  onChange,
  compact,
}: {
  fields: FieldSchema[];
  value: ObjectValue;
  onChange: (value: ObjectValue) => void;
  compact?: boolean;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      {fields.map((field) => (
        <Item
          key={field.key}
          className={cn(
            "flex-wrap gap-2 border-0 bg-muted/40 px-2.5 py-2",
            compact && "px-2 py-1.5"
          )}
        >
          <ItemContent className="min-w-0 flex-1 gap-0.5">
            <ItemTitle className="line-clamp-none text-xs font-medium text-muted-foreground">
              {field.label ?? field.key}
            </ItemTitle>
            <SchemaField
              field={field}
              value={value[field.key] ?? fieldDefault(field)}
              onChange={(next) => onChange({ ...value, [field.key]: next })}
            />
          </ItemContent>
        </Item>
      ))}
    </div>
  );
}

function InferredObject({
  value,
  onChange,
  compact,
}: {
  value: ObjectValue;
  onChange: (value: ObjectValue) => void;
  compact?: boolean;
}) {
  const entries = Object.entries(value);

  function rename(oldKey: string, nextKey: string) {
    if (oldKey === nextKey) return;
    const next: ObjectValue = {};
    for (const [key, entry] of entries) {
      next[key === oldKey ? nextKey : key] = entry;
    }
    onChange(next);
  }

  function remove(key: string) {
    const next = { ...value };
    delete next[key];
    onChange(next);
  }

  function add() {
    let key = "newField";
    let index = 1;
    while (key in value) key = `newField${index++}`;
    onChange({ ...value, [key]: "" });
  }

  return (
    <div className="flex flex-col gap-1.5">
      {entries.map(([key, entry]) => (
        <Item
          key={key}
          className={cn(
            "flex-wrap gap-2 border-0 bg-muted/40 px-2.5 py-2",
            compact && "px-2 py-1.5"
          )}
        >
          <Input
            value={key}
            aria-label="Field name"
            onChange={(event) => rename(key, event.target.value)}
            className="h-9 w-32 bg-background font-mono text-xs"
          />
          <ItemContent className="min-w-0 flex-1">
            <InferredField
              field={key}
              value={entry}
              onChange={(next) => onChange({ ...value, [key]: next })}
            />
          </ItemContent>
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            aria-label={`Remove ${key}`}
            className="border-0 text-muted-foreground hover:text-destructive"
            onClick={() => remove(key)}
          >
            <Trash2 className="size-4" />
          </Button>
        </Item>
      ))}
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="w-full border-0 bg-muted/40"
        onClick={add}
      >
        <Plus className="size-4" />
        Add field
      </Button>
    </div>
  );
}

function SchemaArray({
  schema,
  value,
  onChange,
}: {
  schema: Extract<ObjectArraySchema, { type: "array" }>;
  value: unknown[];
  onChange: (value: unknown[]) => void;
}) {
  function replace(index: number, next: unknown) {
    onChange(value.map((item, position) => (position === index ? next : item)));
  }

  function remove(index: number) {
    onChange(value.filter((_, position) => position !== index));
  }

  function add() {
    if (schema.fields) {
      const item: ObjectValue = {};
      for (const field of schema.fields) item[field.key] = fieldDefault(field);
      onChange([...value, item]);
      return;
    }
    onChange([...value, fieldDefault(schema.item ?? { type: "string" })]);
  }

  return (
    <div className="flex flex-col gap-2">
      {value.map((item, index) => (
        <Card
          key={index}
          className="gap-0 rounded-xl bg-muted/30 py-0 shadow-none ring-0"
        >
          <CardHeader className="flex flex-row items-center justify-between gap-2 px-3 pt-2.5 pb-1.5">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Item {index + 1}
            </CardTitle>
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              aria-label={`Remove item ${index + 1}`}
              className="border-0 text-muted-foreground hover:text-destructive"
              onClick={() => remove(index)}
            >
              <Trash2 className="size-4" />
            </Button>
          </CardHeader>
          <CardContent className="px-3 pb-3">
            {schema.fields ? (
              <SchemaFields
                compact
                fields={schema.fields}
                value={isObject(item) ? item : {}}
                onChange={(next) => replace(index, next)}
              />
            ) : (
              <SchemaField
                field={{
                  key: "",
                  ...(schema.item ?? { type: "string" }),
                }}
                value={item}
                onChange={(next) => replace(index, next)}
              />
            )}
          </CardContent>
        </Card>
      ))}
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="w-full border-0 bg-muted/40"
        onClick={add}
      >
        <Plus className="size-4" />
        Add item
      </Button>
    </div>
  );
}

function InferredArray({
  value,
  onChange,
}: {
  value: unknown[];
  onChange: (value: unknown[]) => void;
}) {
  function replace(index: number, next: unknown) {
    onChange(value.map((item, position) => (position === index ? next : item)));
  }

  function remove(index: number) {
    onChange(value.filter((_, position) => position !== index));
  }

  return (
    <div className="flex flex-col gap-2">
      {value.map((item, index) => (
        <Card
          key={index}
          className="gap-0 rounded-xl bg-muted/30 py-0 shadow-none ring-0"
        >
          <CardHeader className="flex flex-row items-center justify-between gap-2 px-3 pt-2.5 pb-1.5">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Item {index + 1}
            </CardTitle>
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              aria-label={`Remove item ${index + 1}`}
              className="border-0 text-muted-foreground hover:text-destructive"
              onClick={() => remove(index)}
            >
              <Trash2 className="size-4" />
            </Button>
          </CardHeader>
          <CardContent className="px-3 pb-3">
            {isObject(item) ? (
              <InferredObject
                compact
                value={item}
                onChange={(next) => replace(index, next)}
              />
            ) : (
              <InferredField
                field=""
                value={item}
                onChange={(next) => replace(index, next)}
              />
            )}
          </CardContent>
        </Card>
      ))}
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="w-full border-0 bg-muted/40"
        onClick={() => onChange([...value, ""])}
      >
        <Plus className="size-4" />
        Add item
      </Button>
    </div>
  );
}

export interface ObjectArrayControlProps {
  label: string;
  value: ObjectValue | unknown[];
  onChange: (value: ObjectValue | unknown[]) => void;
  /** Describes the fields/types used to render and create rows. */
  schema?: ObjectArraySchema;
}

/** Storybook-style control for object / array props, driven by a schema. */
export function ObjectArrayControl({
  label,
  value,
  onChange,
  schema,
}: ObjectArrayControlProps) {
  const isArray = Array.isArray(value) || schema?.type === "array";

  return (
    <Item className="flex-col items-start gap-2 border-0 bg-transparent px-0 py-2">
      <ItemContent>
        <ItemTitle className="line-clamp-none text-xs font-medium text-muted-foreground">
          {label}
        </ItemTitle>
      </ItemContent>
      {isArray ? (
        schema?.type === "array" ? (
          <SchemaArray
            schema={schema}
            value={Array.isArray(value) ? value : []}
            onChange={(next) => onChange(next)}
          />
        ) : (
          <InferredArray
            value={Array.isArray(value) ? value : []}
            onChange={(next) => onChange(next)}
          />
        )
      ) : schema?.type === "object" ? (
        <SchemaFields
          fields={schema.fields}
          value={isObject(value) ? value : {}}
          onChange={(next) => onChange(next)}
        />
      ) : (
        <InferredObject
          value={isObject(value) ? value : {}}
          onChange={(next) => onChange(next)}
        />
      )}
    </Item>
  );
}
