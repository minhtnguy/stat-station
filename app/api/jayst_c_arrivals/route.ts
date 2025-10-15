import { NextResponse } from "next/server";

function toMinutes(epochSeconds: number) {
	const now = Math.floor(Date.now() / 1000);
	return Math.max(0, Math.round((epochSeconds - now) / 60));
}

export async function GET() {
	const base = process.env.TRANSITER_BASE_URL!;
	const system = process.env.TRANSITER_SYSTEM_ID!;
	const stopId = process.env.JAY_ST_C_MANHATTAN_STOP_ID!; // A41N

	// Fetch the platform details (includes upcoming stopTimes)
	const res = await fetch(`${base}/systems/${system}/stops/${stopId}`, {
		cache: "no-store",
	});
	if (!res.ok) {
		return NextResponse.json(
			{ error: "Transiter upstream failed" },
			{ status: 502 }
		);
	}
	const data = await res.json();

	// Filter to C line only (route id === "C"), map to a slim UI shape
	const arrivals = (data.stopTimes ?? [])
		.filter((s: any) => s?.trip?.route?.id === "C")
		.map((s: any) => {
			// prefer departure time; fall back to arrival time
			const t = Number(s?.departure?.time ?? s?.arrival?.time ?? 0);
			const delay = Number(s?.departure?.delay ?? s?.arrival?.delay ?? 0);
			return {
				epoch: t,
				inMinutes: t ? toMinutes(t) : null,
				delayMinutes: delay ? Math.round(delay / 60) : 0,
				route: s?.trip?.route?.id ?? null,
				destination: s?.trip?.destination?.name ?? null,
				headsign: s?.headsign ?? null,
			};
		})
		// sort soonest first, drop any nulls
		.filter((a: any) => a.inMinutes !== null)
		.sort((a: any, b: any) => (a.epoch ?? 0) - (b.epoch ?? 0))
		.slice(0, 10);

	return NextResponse.json({
		stopId: data.id,
		stopName: data.name,
		direction: "Manhattan-bound",
		route: "C",
		arrivals,
	});
}
