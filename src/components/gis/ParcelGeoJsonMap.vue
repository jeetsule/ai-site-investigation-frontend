<template>
  <div class="parcel-map-root">
    <div class="parcel-map-frame" :style="frameStyle">
      <div class="parcel-map-overlay" v-if="hasRenderableData">
        <button
          type="button"
          class="parcel-map-btn"
          @click="setStreetView"
        >
          Street View
        </button>

        <button
          type="button"
          class="parcel-map-btn"
          @click="setHybridView"
        >
          Hybrid View
        </button>

        <button
          type="button"
          class="parcel-map-btn parcel-map-btn--primary"
          @click="openExpandedMap"
        >
          Expand
        </button>
      </div>

      <div ref="inlineMapEl" class="parcel-map-view"></div>
    </div>

    <Teleport to="body">
      <div
        v-if="isExpanded"
        class="parcel-map-modal-overlay"
        @click.self="closeExpandedMap"
      >
        <div class="parcel-map-modal">
          <div class="parcel-map-modal-header">
            <div class="parcel-map-modal-actions">
              <button
                type="button"
                class="parcel-map-btn"
                @click="setStreetView"
              >
                Street View
              </button>

              <button
                type="button"
                class="parcel-map-btn"
                @click="setHybridView"
              >
                Hybrid View
              </button>

              <button
                type="button"
                class="parcel-map-close-btn"
                @click="closeExpandedMap"
              >
                ✕
              </button>
            </div>
          </div>

          <div class="parcel-map-modal-body">
            <div ref="modalMapEl" class="parcel-map-modal-view"></div>
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from "vue";

import Map from "@arcgis/core/Map.js";
import MapView from "@arcgis/core/views/MapView.js";
import GeoJSONLayer from "@arcgis/core/layers/GeoJSONLayer.js";
import GraphicsLayer from "@arcgis/core/layers/GraphicsLayer.js";
import Graphic from "@arcgis/core/Graphic.js";

const props = defineProps({
  responsePacket: {
    type: Object,
    required: true
  },
  basemap: {
    type: String,
    default: "hybrid"
  },
  height: {
    type: String,
    default: "260px"
  },
  expandedHeight: {
    type: String,
    default: "75vh"
  },
  useGeoJsonLayer: {
    type: Boolean,
    default: true
  },
  zoom: {
    type: Number,
    default: 17
  }
});

const inlineMapEl = ref(null);
const modalMapEl = ref(null);

const inlineView = ref(null);
const modalView = ref(null);

const inlineMap = ref(null);
const modalMap = ref(null);

const inlineLayer = ref(null);
const modalLayer = ref(null);

const inlineBlobUrl = ref(null);
const modalBlobUrl = ref(null);

const isExpanded = ref(false);
const currentBasemap = ref(props.basemap || "hybrid");

const frameStyle = computed(() => ({
  height: props.height,
  width: "100%"
}));

const hasRenderableData = computed(() => {
  const featureCollection = extractFeatureCollection(props.responsePacket);
  return !!featureCollection?.features?.length;
});

function revokeBlobUrl(blobUrlRef) {
  if (blobUrlRef.value) {
    URL.revokeObjectURL(blobUrlRef.value);
    blobUrlRef.value = null;
  }
}

function normalizeFeatureCollection(packet) {
  if (!packet) {
    return null;
  }

  if (packet.rawResponse) {
    const raw = typeof packet.rawResponse === "string"
      ? JSON.parse(packet.rawResponse)
      : packet.rawResponse;

    if (raw?.parcels?.type === "FeatureCollection") {
      return raw.parcels;
    }

    if (raw?.type === "FeatureCollection") {
      return raw;
    }
  }

  if (packet.geometryGeoJson) {
    const geometry = typeof packet.geometryGeoJson === "string"
      ? JSON.parse(packet.geometryGeoJson)
      : packet.geometryGeoJson;

    return {
      type: "FeatureCollection",
      features: [
        {
          type: "Feature",
          geometry,
          properties: {
            headline: packet.fullAddress || "Selected Site",
            address: packet.fullAddress || packet.streetAddress || null,
            owner: packet.ownerName || null,
            parcelnumb: packet.parcelNumber || packet.parcelNumberClean || null,
            zoning: packet.zoningCode || null,
            zoning_description: packet.zoningDescription || null,
            acreage: packet.lotAreaAcres || null
          }
        }
      ]
    };
  }

  return null;
}

function extractFeatureCollection(packet) {
  try {
    return normalizeFeatureCollection(packet);
  } catch (error) {
    console.error("Unable to normalize parcel feature collection", error);
    return null;
  }
}

function getPopupTemplate() {
  return {
    title: "{headline}",
    content: `
      <b>Address:</b> {address}<br/>
      <b>Parcel:</b> {parcelnumb}<br/>
      <b>Owner:</b> {owner}<br/>
      <b>Zoning:</b> {zoning} {zoning_description}<br/>
      <b>Acres:</b> {acreage}
    `
  };
}

function getPolygonSymbol() {
  return {
    type: "simple-fill",
    color: [255, 0, 0, 0.14],
    outline: {
      color: [255, 0, 0, 1],
      width: 3
    }
  };
}

function getPointSymbol() {
  return {
    type: "simple-marker",
    style: "circle",
    size: 12,
    color: [255, 255, 255, 0.95],
    outline: {
      color: [255, 0, 0, 1],
      width: 3
    }
  };
}

function buildLayerFromFeatureCollection(featureCollection, blobUrlRef) {
  const blob = new Blob([JSON.stringify(featureCollection)], {
    type: "application/json"
  });

  blobUrlRef.value = URL.createObjectURL(blob);

  return new GeoJSONLayer({
    url: blobUrlRef.value,
    title: "Parcel Boundary",
    renderer: {
      type: "simple",
      symbol: getPolygonSymbol()
    },
    popupTemplate: getPopupTemplate()
  });
}

function buildGraphicsLayer(featureCollection) {
  const layer = new GraphicsLayer({
    title: "Parcel Boundary"
  });

  for (const feature of featureCollection.features || []) {
    const properties = feature.properties || {};
    const fields = properties.fields || {};

    const attributes = {
      headline: properties.headline || fields.address || properties.address || "Selected Site",
      address: fields.address || properties.address || null,
      owner: fields.owner || properties.owner || null,
      parcelnumb: fields.parcelnumb || properties.parcelnumb || null,
      zoning: fields.zoning || properties.zoning || null,
      zoning_description: fields.zoning_description || properties.zoning_description || null,
      acreage: fields.ll_gisacre || properties.acreage || null
    };

    if (feature?.geometry?.type === "Polygon") {
      const polygonCoordinates = feature.geometry.coordinates || [];
      const rings = polygonCoordinates;
      if (!rings?.length) {
        continue;
      }

      layer.add(new Graphic({
        geometry: {
          type: "polygon",
          rings,
          spatialReference: { wkid: 4326 }
        },
        attributes,
        symbol: getPolygonSymbol(),
        popupTemplate: getPopupTemplate()
      }));
      continue;
    }

    if (feature?.geometry?.type === "Point") {
      const coordinates = feature.geometry.coordinates;
      if (!Array.isArray(coordinates) || coordinates.length < 2) {
        continue;
      }

      layer.add(new Graphic({
        geometry: {
          type: "point",
          longitude: coordinates[0],
          latitude: coordinates[1],
          spatialReference: { wkid: 4326 }
        },
        attributes,
        symbol: getPointSymbol(),
        popupTemplate: getPopupTemplate()
      }));
    }
  }

  return layer;
}

function getFallbackCenter() {
  const packet = props.responsePacket || {};

  if (packet.longitude != null && packet.latitude != null) {
    return [Number(packet.longitude), Number(packet.latitude)];
  }

  try {
    const raw = typeof packet.rawResponse === "string"
      ? JSON.parse(packet.rawResponse)
      : packet.rawResponse;

    const feature = raw?.parcels?.features?.[0];
    const fields = feature?.properties?.fields;

    if (fields?.lon != null && fields?.lat != null) {
      return [Number(fields.lon), Number(fields.lat)];
    }

    const addressPoint = feature?.properties?.addresses?.[0];
    if (addressPoint?.a_lon != null && addressPoint?.a_lat != null) {
      return [Number(addressPoint.a_lon), Number(addressPoint.a_lat)];
    }
  } catch (error) {
    console.warn("Unable to derive fallback center from raw parcel response", error);
  }

  return [-96.65823, 32.681418];
}

function setStreetView() {
  currentBasemap.value = "streets-vector";

  if (inlineMap.value) {
    inlineMap.value.basemap = currentBasemap.value;
  }

  if (modalMap.value) {
    modalMap.value.basemap = currentBasemap.value;
  }
}

function setHybridView() {
  currentBasemap.value = "hybrid";

  if (inlineMap.value) {
    inlineMap.value.basemap = currentBasemap.value;
  }

  if (modalMap.value) {
    modalMap.value.basemap = currentBasemap.value;
  }
}

function attachInlineClickBehavior(viewRef) {
  if (!viewRef.value) {
    return;
  }

  viewRef.value.on("click", async () => {
    if (!isExpanded.value) {
      await openExpandedMap();
    }
  });
}

async function clearLayer(mapRef, layerRef, blobUrlRef) {
  if (layerRef.value && mapRef.value) {
    mapRef.value.remove(layerRef.value);
  }

  layerRef.value = null;
  revokeBlobUrl(blobUrlRef);
}

async function destroyView(viewRef, mapRef, layerRef, blobUrlRef) {
  await clearLayer(mapRef, layerRef, blobUrlRef);

  if (viewRef.value) {
    viewRef.value.destroy();
    viewRef.value = null;
  }

  mapRef.value = null;
}

async function renderPacket(viewRef, mapRef, layerRef, blobUrlRef) {
  if (!viewRef.value || !mapRef.value) {
    return;
  }

  await clearLayer(mapRef, layerRef, blobUrlRef);

  const featureCollection = extractFeatureCollection(props.responsePacket);
  if (!featureCollection?.features?.length) {
    return;
  }

  const layer = props.useGeoJsonLayer
    ? buildLayerFromFeatureCollection(featureCollection, blobUrlRef)
    : buildGraphicsLayer(featureCollection);

  layerRef.value = layer;
  mapRef.value.add(layer);

  if (typeof layer.when === "function") {
    await layer.when();
  }

  if (typeof layer.queryExtent === "function") {
    const result = await layer.queryExtent();
    if (result?.extent) {
      await viewRef.value.goTo(result.extent.expand(1.6));
      return;
    }
  }

  if (layer.graphics?.length) {
    await viewRef.value.goTo(layer.graphics.toArray());
    return;
  }

  await viewRef.value.goTo({
    center: getFallbackCenter(),
    zoom: props.zoom
  });
}

async function createInlineView() {
  if (!inlineMapEl.value) {
    return;
  }

  inlineMap.value = new Map({
    basemap: currentBasemap.value
  });

  inlineView.value = new MapView({
    container: inlineMapEl.value,
    map: inlineMap.value,
    zoom: props.zoom,
    center: getFallbackCenter(),
    popup: {
      dockEnabled: false
    }
  });

  await inlineView.value.when();
  attachInlineClickBehavior(inlineView);
  await renderPacket(inlineView, inlineMap, inlineLayer, inlineBlobUrl);
}

async function createModalView() {
  if (!modalMapEl.value) {
    return;
  }

  modalMap.value = new Map({
    basemap: currentBasemap.value
  });

  modalView.value = new MapView({
    container: modalMapEl.value,
    map: modalMap.value,
    zoom: props.zoom,
    center: getFallbackCenter(),
    popup: {
      dockEnabled: false
    }
  });

  await modalView.value.when();
  await renderPacket(modalView, modalMap, modalLayer, modalBlobUrl);
}

async function openExpandedMap() {
  if (isExpanded.value) {
    return;
  }

  isExpanded.value = true;
  await nextTick();
  await createModalView();
}

async function closeExpandedMap() {
  isExpanded.value = false;
  await destroyView(modalView, modalMap, modalLayer, modalBlobUrl);
}

function handleEscape(event) {
  if (event.key === "Escape" && isExpanded.value) {
    closeExpandedMap();
  }
}

watch(
  () => props.responsePacket,
  async () => {
    if (inlineView.value) {
      await renderPacket(inlineView, inlineMap, inlineLayer, inlineBlobUrl);
    }

    if (modalView.value) {
      await renderPacket(modalView, modalMap, modalLayer, modalBlobUrl);
    }
  },
  { deep: true }
);

watch(
  () => props.useGeoJsonLayer,
  async () => {
    if (inlineView.value) {
      await renderPacket(inlineView, inlineMap, inlineLayer, inlineBlobUrl);
    }

    if (modalView.value) {
      await renderPacket(modalView, modalMap, modalLayer, modalBlobUrl);
    }
  }
);

watch(
  () => props.basemap,
  (newBasemap) => {
    currentBasemap.value = newBasemap || "hybrid";

    if (inlineMap.value) {
      inlineMap.value.basemap = currentBasemap.value;
    }

    if (modalMap.value) {
      modalMap.value.basemap = currentBasemap.value;
    }
  }
);

onMounted(async () => {
  await createInlineView();
  window.addEventListener("keydown", handleEscape);
});

onBeforeUnmount(async () => {
  window.removeEventListener("keydown", handleEscape);
  await destroyView(modalView, modalMap, modalLayer, modalBlobUrl);
  await destroyView(inlineView, inlineMap, inlineLayer, inlineBlobUrl);
});
</script>

<style scoped>
.parcel-map-root {
  width: 100%;
}

.parcel-map-frame {
  position: relative;
  width: 100%;
  border-radius: 14px;
  overflow: hidden;
  border: 1px solid #d1d5db;
  background: #f8fafc;
}

.parcel-map-overlay {
  position: absolute;
  top: 12px;
  right: 12px;
  z-index: 10;
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.parcel-map-btn {
  border: 1px solid rgba(209, 213, 219, 0.95);
  background: rgba(255, 255, 255, 0.96);
  color: #111827;
  border-radius: 10px;
  padding: 8px 12px;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  box-shadow: 0 2px 10px rgba(15, 23, 42, 0.12);
}

.parcel-map-btn:hover {
  background: #ffffff;
}

.parcel-map-btn--primary {
  border-color: #b91c1c;
  color: #b91c1c;
}

.parcel-map-view {
  width: 100%;
  height: 100%;
  min-height: 220px;
}

.parcel-map-modal-overlay {
  position: fixed;
  inset: 0;
  z-index: 3000;
  background: rgba(15, 23, 42, 0.55);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
}

.parcel-map-modal {
  width: min(1100px, 96vw);
  height: min(82vh, 900px);
  background: #ffffff;
  border-radius: 18px;
  box-shadow: 0 24px 80px rgba(0, 0, 0, 0.25);
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.parcel-map-modal-header {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  padding: 14px 18px;
  border-bottom: 1px solid #e5e7eb;
}

.parcel-map-modal-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.parcel-map-close-btn {
  border: none;
  background: transparent;
  font-size: 20px;
  line-height: 1;
  cursor: pointer;
  color: #374151;
  padding: 0 4px;
}

.parcel-map-modal-body {
  flex: 1;
  min-height: 0;
  padding: 12px;
}

.parcel-map-modal-view {
  width: 100%;
  height: 100%;
  min-height: v-bind(expandedHeight);
  border-radius: 14px;
  overflow: hidden;
}
</style>
