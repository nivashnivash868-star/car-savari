import type { Vehicle } from "./content";
export default function Car({ vehicle }: { vehicle: Vehicle }) {
  return (
    <img
      draggable={false}
      className="car showroom-card"
      loading="lazy"
      src={"/cinema/" + vehicle.image + ".webp"}
      alt={vehicle.paint + " " + vehicle.model}
    />
  );
}
