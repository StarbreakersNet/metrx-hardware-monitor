<script setup>
import SA from "@/components/c/sA.vue";
import SButton from "@/components/c/sButton.vue";
import SDataTable from "@/components/c/sDataTable.vue";
import SFlex from "@/components/c/sFlex.vue";
import STag from "@/components/c/sTag.vue";
import SText from "@/components/c/sText.vue";
import { computed, h, ref } from "vue";
import { useI18n } from "vue-i18n";

/**
 * Tableau : toutes les valeurs dans un seul tableau, comme l'ancienne page. Arborescence
 * composant → source de la lib → valeurs, avec l'unité dans sa propre colonne.
 */
const props = defineProps({
  sections: {
    type: Array,
    required: true,
  },
  showKeys: {
    type: Boolean,
    default: true,
  },
});

const { t } = useI18n();
const collapsed = ref(new Set());

const data = computed(() => {
  const components = [];

  props.sections.forEach(section => {
    // Clés préfixées : un composant et une source portent le même nom (cpu, mem, time), et deux
    // lignes de même clé ne se replient pas l'une sans l'autre
    let component = components.find(item => item.name === section.component);

    if (!component) {
      component = {
        key: "component:" + section.component,
        name: section.component,
        kind: "component",
        children: [],
      };
      components.push(component);
    }
    component.children.push({
      key: "source:" + section.id,
      kind: "source",
      fn: section.fn,
      title: section.title,
      doc: section.doc,
      children: section.rows.map(row => ({
        ...row,
        fieldKey: row.key,
        key: row.id,
        kind: "field",
      })),
    });
  });

  return components.map(component => {
    const rows = component.children.flatMap(source => source.children);

    return {
      ...component,
      count: rows.length,
      missing: rows.filter(row => row.missing).length,
    };
  });
});

const parentKeys = computed(() =>
  data.value.flatMap(component => [component.key, ...component.children.map(child => child.key)])
);
const expandedRowKeys = computed(() => parentKeys.value.filter(key => !collapsed.value.has(key)));
const totals = computed(() => ({
  count: data.value.reduce((total, component) => total + component.count, 0),
  missing: data.value.reduce((total, component) => total + component.missing, 0),
}));

function onExpandedChange(keys) {
  collapsed.value = new Set(parentKeys.value.filter(key => !keys.includes(key)));
}

function expandAll() {
  collapsed.value = new Set();
}

function collapseAll() {
  collapsed.value = new Set(data.value.map(component => component.key));
}

function renderName(row) {
  switch (row.kind) {
    case "component":
      return h(SFlex, { align: "center", size: "small", inline: true }, () => [
        h(SText, { strong: true }, () => t(`stats.components.${row.name}`)),
        h(SText, { depth: 3 }, () => t("stats.valueCount", { count: row.count }, row.count)),
        row.missing
          ? h(STag, { size: "small" }, () =>
              t("stats.missingCount", { count: row.missing }, row.missing)
            )
          : null,
      ]);
    case "source":
      return h(SFlex, { align: "center", size: "small", inline: true }, () => [
        props.showKeys ? h(SText, { code: true, type: "primary" }, () => row.fn) : null,
        h(SText, { depth: 3 }, () => row.title),
        h(SA, { href: row.doc, target: "_blank" }, () => t("stats.documentation")),
      ]);
    default:
      return row.label;
  }
}

const columns = computed(() => {
  const list = [
    {
      title: t("stats.columns.name"),
      key: "label",
      minWidth: 220,
      render: renderName,
      // Les lignes de composant et de source occupent toute la largeur
      colSpan: row => (row.kind === "field" ? 1 : props.showKeys ? 4 : 3),
    },
  ];

  if (props.showKeys) {
    list.push({
      title: t("stats.columns.key"),
      key: "key",
      minWidth: 140,
      render: row =>
        row.kind === "field" ? h(SText, { code: true, depth: 3 }, () => row.fieldKey) : null,
    });
  }

  list.push(
    {
      title: t("stats.columns.value"),
      key: "value",
      align: "right",
      minWidth: 140,
      render: row => {
        if (row.kind !== "field") {
          return null;
        }
        if (row.missing) {
          return h(STag, { size: "small" }, () => t("stats.notReported"));
        }
        return h(SFlex, { vertical: true, align: "end", size: 2 }, () => [
          h(SText, { strong: true, class: "table-number" }, () => row.number),
          row.note ? h(SText, { type: "info", class: "table-note" }, () => row.note) : null,
        ]);
      },
    },
    {
      title: t("stats.columns.unit"),
      key: "unit",
      width: 80,
      render: row => (row.kind !== "field" ? null : row.missing ? "—" : row.unit),
    }
  );

  return list;
});

function rowClassName(row) {
  return "row-" + row.kind;
}
</script>

<template>
  <s-flex vertical>
    <s-flex align="center" justify="space-between">
      <s-text depth="3">
        {{ t("stats.tableSummary", { count: totals.count, missing: totals.missing }) }}
      </s-text>
      <s-flex>
        <s-button size="small" @click="expandAll()">{{ t("stats.expandAll") }}</s-button>
        <s-button size="small" @click="collapseAll()">{{ t("stats.collapseAll") }}</s-button>
      </s-flex>
    </s-flex>
    <s-data-table
      :columns="columns"
      :data="data"
      :expanded-row-keys="expandedRowKeys"
      :indent="20"
      :row-class-name="rowClassName"
      :row-key="row => row.key"
      :scroll-x="640"
      children-key="children"
      size="small"
      @update:expanded-row-keys="onExpandedChange" />
  </s-flex>
</template>

<style lang="sass" scoped>
:deep(.row-component td)
  background-color: var(--n-th-color)

:deep(.table-number)
  font-variant-numeric: tabular-nums

:deep(.table-note)
  font-size: .8em
</style>
