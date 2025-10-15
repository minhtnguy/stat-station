"use client";
import Image from "next/image";
import data from "@/public/data.json";
import { useEffect, useState } from "react";

type Arrival = {
	inMinutes: number | null;
	delayMinutes: number;
	route: string | null;
	destination: string | null;
	headsign: string | null;
};

export default function Home() {
	const [trainData, setTrainData] = useState<any>(null);
	const [error, setError] = useState<string | null>(null);
	const [currentAthlete, setCurrentAthlete] = useState({
		name: "???",
		team: "",
		image: "",
		fact: "",
	});
	const [audio, setAudio] = useState<HTMLAudioElement | null>(null);
	const [isPlaying, setIsPlaying] = useState(false);

	// Initialize audio
	useEffect(() => {
		const audioElement = new Audio("/subway-sounds.mp3");
		audioElement.loop = true;
		audioElement.volume = 0.3; // Set volume to 30%
		setAudio(audioElement);

		return () => {
			audioElement.pause();
			audioElement.src = "";
		};
	}, []);

	// Function to toggle audio playback
	const toggleAudio = () => {
		if (!audio) return;

		if (isPlaying) {
			audio.pause();
			setIsPlaying(false);
		} else {
			audio.play().catch(console.error);
			setIsPlaying(true);
		}
	};

	useEffect(() => {
		let alive = true;

		async function tick() {
			try {
				const r = await fetch("/api/jayst_c_arrivals", { cache: "no-store" });
				if (!r.ok) throw new Error(`HTTP ${r.status}`);
				const j = await r.json();
				if (alive) {
					setTrainData(j);
					setError(null);
				}
			} catch (e: any) {
				if (alive) setError(e?.message ?? "Fetch error");
			}
		}

		tick();
		const id = setInterval(tick, 5000);
		return () => {
			alive = false;
			clearInterval(id);
		};
	}, []);

	// Function to map arrival minutes to athlete number
	const getAthleteForArrivalTime = (inMinutes: number | null) => {
		if (inMinutes === null)
			return { name: "???", team: "", image: "", fact: "" };

		// Map arrival minutes to athlete numbers (1-20)
		const athleteNumber = Math.min(Math.max(1, Math.ceil(inMinutes)), 20);
		const athleteKey = athleteNumber.toString() as keyof typeof data;

		return data[athleteKey] ?? { name: "???", team: "", image: "", fact: "" };
	};

	const arrivals: Arrival[] = trainData?.arrivals ?? [];
	const nextArrival = arrivals[0]; // Get the next arrival
	const athleteForDisplay = nextArrival
		? getAthleteForArrivalTime(nextArrival.inMinutes)
		: currentAthlete;

	return (
		<div>
			<div className="bg-black text-white w-full h-12 flex items-center justify-between p-8">
				<p className="text-2xl font-bold">Stat Station</p>
				<button
					onClick={toggleAudio}
					className="bg-white text-black px-3 text-sm py-2 rounded-lg hover:bg-gray-200 transition-colors"
				>
					{isPlaying ? "🔊" : "🔇"}
				</button>
			</div>
			<div className="w-full h-full p-16 items-center flex gap-6">
				<p className="text-5xl font-bold">The Manhattan bound</p>
				<Image src="/c.svg" alt="C Line" width={75} height={75} />
				<p className="text-5xl font-bold">line to 168th Street</p>
			</div>
			<div className="w-full h-full p-16 items-center flex gap-6">
				<p className="text-5xl font-bold">from Jay St-MetroTech is</p>
				<div className="flex flex-col items-center gap-4">
					{athleteForDisplay?.image ? (
						<Image
							src={athleteForDisplay.image}
							alt={athleteForDisplay.name}
							width={200}
							height={200}
						/>
					) : (
						<div className="w-[200px] h-[200px] bg-gray-300 flex items-center justify-center text-gray-600">
							No Image
						</div>
					)}
					<div className="text-center gap-2">
						<h3 className="text-lg font-bold text-black">
							{athleteForDisplay?.name}
						</h3>
						<p className="text-base text-gray-800 max-w-md">
							{athleteForDisplay?.fact}
						</p>
						<p className="text-sm text-gray-500 max-w-md">
							{athleteForDisplay?.team}
						</p>
					</div>
				</div>
				<p className="text-5xl font-bold">
					{nextArrival?.inMinutes === 1 ? "minute" : "minutes"} away.
				</p>
			</div>
			<Image src="/train.png" alt="Subway" width={1440} height={500} />

			{/* Debug info - remove in production */}
			<div className="p-4 bg-gray-100 text-sm">
				<p>Train data loaded: {trainData ? "Yes" : "No"}</p>
				<p>Error: {error || "None"}</p>
				<p>Total arrivals: {arrivals.length}</p>
				{nextArrival && (
					<>
						<p>Next arrival: {nextArrival.inMinutes} minutes</p>
						<p>Showing athlete: {athleteForDisplay?.name}</p>
						{nextArrival.delayMinutes ? (
							<p>Delay: {nextArrival.delayMinutes}m</p>
						) : null}
					</>
				)}
				{arrivals.length === 0 && trainData && <p>No C train arrivals found</p>}
			</div>
		</div>
	);
}
