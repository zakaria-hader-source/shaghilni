<?php
// Shared Store Exact Location Map Pin Picker (Leaflet + numeric inputs fallback)
$mapLat = isset($mapLat) && $mapLat !== '' ? (float)$mapLat : 32.5568;
$mapLng = isset($mapLng) && $mapLng !== '' ? (float)$mapLng : 35.8469;
?>
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
<div class="border rounded-3 p-2 bg-light">
    <div class="d-flex justify-content-between align-items-center mb-2">
        <span class="small text-muted"><i class="fa-solid fa-map-pin text-danger me-1"></i>Click on the map to pin your exact store location</span>
        <button type="button" class="btn btn-outline-secondary btn-sm py-0" onclick="useMyBrowserLocation()">
            <i class="fa-solid fa-crosshairs me-1"></i>Use GPS
        </button>
    </div>
    <div id="storeMapPicker" class="rounded border mb-2" style="height: 200px; background: #e2e8f0;"></div>
    <div class="row g-2">
        <div class="col-6">
            <div class="input-group input-group-sm">
                <span class="input-group-text">Lat</span>
                <input type="number" step="0.0000001" name="latitude" id="latInput" class="form-control" value="<?= e($mapLat) ?>">
            </div>
        </div>
        <div class="col-6">
            <div class="input-group input-group-sm">
                <span class="input-group-text">Lng</span>
                <input type="number" step="0.0000001" name="longitude" id="lngInput" class="form-control" value="<?= e($mapLng) ?>">
            </div>
        </div>
    </div>
</div>
<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
<script>
document.addEventListener('DOMContentLoaded', function () {
    if (typeof L === 'undefined') return;
    const latInput = document.getElementById('latInput');
    const lngInput = document.getElementById('lngInput');
    const initLat = parseFloat(latInput.value) || 32.5568;
    const initLng = parseFloat(lngInput.value) || 35.8469;
    const map = L.map('storeMapPicker').setView([initLat, initLng], 13);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19 }).addTo(map);
    const marker = L.marker([initLat, initLng], { draggable: true }).addTo(map);

    function setPin(lat, lng) {
        marker.setLatLng([lat, lng]);
        latInput.value = lat.toFixed(6);
        lngInput.value = lng.toFixed(6);
    }
    map.on('click', function (ev) { setPin(ev.latlng.lat, ev.latlng.lng); });
    marker.on('dragend', function () { const p = marker.getLatLng(); setPin(p.lat, p.lng); });

    // Re-render map tiles properly when switching Bootstrap pills
    const bizTab = document.getElementById('business-tab');
    if (bizTab) {
        bizTab.addEventListener('shown.bs.tab', function () { setTimeout(() => map.invalidateSize(), 150); });
    }
    window._shaghelnyMapSetPin = function (lat, lng) { map.setView([lat, lng], 15); setPin(lat, lng); };
});
function useMyBrowserLocation() {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(function (pos) {
        if (window._shaghelnyMapSetPin) window._shaghelnyMapSetPin(pos.coords.latitude, pos.coords.longitude);
    });
}
</script>
