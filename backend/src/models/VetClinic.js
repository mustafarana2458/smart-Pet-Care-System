/**
 * Veterinary clinic in Pakistan. Content comes from backend/src/seed/data/: vetClinics.js (Lahore,
 * by hand), vetClinicsPakistan.js (other major cities, by hand) and vetClinicsOsm.js (OpenStreetMap).
 * `verified` stays false until a person has called the clinic and confirmed the details.
 */
import mongoose from 'mongoose';

export const CLINIC_SERVICES = ['emergency', 'surgery', 'vaccination', 'grooming', 'boarding', 'laboratory', 'xray_ultrasound'];

const clinicSchema = new mongoose.Schema(
  {
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    name: { type: String, required: true, trim: true },
    area: { type: String, required: true, trim: true },
    address: { type: String, required: true, trim: true },
    city: { type: String, required: true, trim: true },
    phones: { type: [String], default: [] },
    timings: { type: String, default: '' },      // free text, e.g. "Mon–Sat 12:00–22:00"
    open24h: { type: Boolean, default: false },
    services: { type: [{ type: String, enum: CLINIC_SERVICES }], default: [] },
    // GeoJSON point: coordinates are [longitude, latitude]
    location: {
      type: { type: String, enum: ['Point'], default: 'Point' },
      coordinates: {
        type: [Number],
        required: true,
        validate: {
          validator: ([lng, lat]) => lng >= -180 && lng <= 180 && lat >= -90 && lat <= 90,
          message: 'Invalid coordinates',
        },
      },
    },
    locationPrecision: { type: String, enum: ['exact', 'approximate'], default: 'approximate' },
    verified: { type: Boolean, default: false },
    lastChecked: { type: Date, default: null },
    source: {
      label: { type: String, required: true },
      url: { type: String, required: true },
    },
    osmData: { type: Boolean, default: false }, // data taken from OpenStreetMap (needs attribution)
    notes: { type: String, default: '' },
  },
  { timestamps: true }
);

clinicSchema.index({ location: '2dsphere' });
clinicSchema.index({ city: 1, area: 1 });

clinicSchema.methods.toPublicJSON = function toPublicJSON(distanceMeters) {
  const [lng, lat] = this.location.coordinates;
  return {
    id: this._id.toString(),
    slug: this.slug,
    name: this.name,
    area: this.area,
    address: this.address,
    city: this.city,
    phones: this.phones,
    timings: this.timings,
    open24h: this.open24h,
    services: this.services,
    lat,
    lng,
    locationPrecision: this.locationPrecision,
    verified: this.verified,
    lastChecked: this.lastChecked,
    source: { label: this.source.label, url: this.source.url },
    osmData: this.osmData,
    notes: this.notes,
    distanceKm: distanceMeters === undefined ? null : Math.round(distanceMeters / 100) / 10,
  };
};

export const VetClinic = mongoose.model('VetClinic', clinicSchema);
