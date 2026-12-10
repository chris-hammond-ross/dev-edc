import React, { useCallback, useEffect, useRef, useState } from "react";
import "./ScrollArea.css";

export type ScrollAreaProps = {
	className?: string;
	children: React.ReactNode;
};

const TRACK_INSET = 4;
const MIN_THUMB_HEIGHT = 24;
const HIDE_DELAY = 1000;

const ScrollArea: React.FC<ScrollAreaProps> = ({ className, children }) => {
	const viewportRef = useRef<HTMLDivElement>(null);
	const contentRef = useRef<HTMLDivElement>(null);
	const hideTimer = useRef<number>();
	const drag = useRef<{ startY: number; startScroll: number } | null>(null);

	const [thumb, setThumb] = useState({ height: 0, top: 0 });
	const [scrolling, setScrolling] = useState(false);
	const [dragging, setDragging] = useState(false);

	const update = useCallback(() => {
		const viewport = viewportRef.current;
		if (!viewport) return;
		const { clientHeight, scrollHeight, scrollTop } = viewport;
		if (scrollHeight <= clientHeight) {
			setThumb({ height: 0, top: 0 });
			return;
		}
		const track = clientHeight - TRACK_INSET * 2;
		const height = Math.max(
			(clientHeight / scrollHeight) * track,
			MIN_THUMB_HEIGHT,
		);
		const top =
			TRACK_INSET +
			(scrollTop / (scrollHeight - clientHeight)) * (track - height);
		setThumb({ height, top });
	}, []);

	useEffect(() => {
		update();
		const observer = new ResizeObserver(update);
		if (viewportRef.current) observer.observe(viewportRef.current);
		if (contentRef.current) observer.observe(contentRef.current);
		return () => {
			observer.disconnect();
			window.clearTimeout(hideTimer.current);
		};
	}, [update]);

	const handleScroll = () => {
		update();
		setScrolling(true);
		window.clearTimeout(hideTimer.current);
		hideTimer.current = window.setTimeout(
			() => setScrolling(false),
			HIDE_DELAY,
		);
	};

	const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
		const viewport = viewportRef.current;
		if (!viewport) return;
		e.preventDefault();
		e.currentTarget.setPointerCapture(e.pointerId);
		drag.current = { startY: e.clientY, startScroll: viewport.scrollTop };
		setDragging(true);
	};

	const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
		const viewport = viewportRef.current;
		if (!drag.current || !viewport) return;
		const { clientHeight, scrollHeight } = viewport;
		const track = clientHeight - TRACK_INSET * 2;
		const scrollPerPixel =
			(scrollHeight - clientHeight) / (track - thumb.height);
		viewport.scrollTop =
			drag.current.startScroll +
			(e.clientY - drag.current.startY) * scrollPerPixel;
	};

	const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
		e.currentTarget.releasePointerCapture(e.pointerId);
		drag.current = null;
		setDragging(false);
	};

	const visible = scrolling || dragging;

	return (
		<div className="scroll-area">
			<div
				ref={viewportRef}
				className="scroll-area-viewport"
				onScroll={handleScroll}
			>
				<div ref={contentRef} className={className}>
					{children}
				</div>
			</div>
			{thumb.height > 0 && (
				<div
					className={`scroll-area-thumb ${visible ? "visible" : ""}`}
					style={{
						height: thumb.height,
						transform: `translateY(${thumb.top}px)`,
					}}
					onPointerDown={handlePointerDown}
					onPointerMove={handlePointerMove}
					onPointerUp={handlePointerUp}
					onPointerCancel={handlePointerUp}
				/>
			)}
		</div>
	);
};

export default ScrollArea;
