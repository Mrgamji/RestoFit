import { useState } from "react";
import { Star, Send, User } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface Review {
  id: string;
  userName: string;
  rating: number;
  comment: string;
  date: string;
}

// Mock reviews per restaurant
const mockReviews: Record<string, Review[]> = {
  "1": [
    { id: "r1", userName: "Amina O.", rating: 5, comment: "Best jollof in Abuja! Always fresh and spicy 🔥", date: "2 days ago" },
    { id: "r2", userName: "Chidi N.", rating: 4, comment: "Good food, delivery was a bit slow though", date: "1 week ago" },
    { id: "r3", userName: "Fatima B.", rating: 5, comment: "The pounded yam and egusi is heavenly!", date: "2 weeks ago" },
  ],
  "2": [
    { id: "r4", userName: "Emeka K.", rating: 4, comment: "Chicken meal box is always consistent", date: "3 days ago" },
    { id: "r5", userName: "Blessing A.", rating: 3, comment: "Shawarma was okay, expected more filling", date: "1 week ago" },
  ],
  "3": [
    { id: "r6", userName: "Tunde M.", rating: 5, comment: "Great ambiance and food quality. Love it!", date: "5 days ago" },
  ],
};

interface Props {
  restaurantId: string;
}

const StarRating = ({ rating, onRate, size = "md" }: { rating: number; onRate?: (r: number) => void; size?: "sm" | "md" }) => {
  const [hover, setHover] = useState(0);
  const starSize = size === "sm" ? "w-3.5 h-3.5" : "w-6 h-6";

  return (
    <div className="flex gap-0.5">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          onClick={() => onRate?.(star)}
          onMouseEnter={() => onRate && setHover(star)}
          onMouseLeave={() => onRate && setHover(0)}
          className={onRate ? "cursor-pointer" : "cursor-default"}
          disabled={!onRate}
        >
          <Star
            className={`${starSize} ${
              star <= (hover || rating)
                ? "fill-warning text-warning"
                : "text-muted-foreground/30"
            } transition-colors`}
          />
        </button>
      ))}
    </div>
  );
};

const ReviewSection = ({ restaurantId }: Props) => {
  const { toast } = useToast();
  const [reviews, setReviews] = useState<Review[]>(mockReviews[restaurantId] || []);
  const [showForm, setShowForm] = useState(false);
  const [newRating, setNewRating] = useState(0);
  const [newComment, setNewComment] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const avgRating = reviews.length > 0
    ? (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1)
    : "0";

  const ratingCounts = [5, 4, 3, 2, 1].map((star) => ({
    star,
    count: reviews.filter((r) => r.rating === star).length,
    pct: reviews.length > 0 ? (reviews.filter((r) => r.rating === star).length / reviews.length) * 100 : 0,
  }));

  const handleSubmit = () => {
    if (newRating === 0 || !newComment.trim()) {
      toast({ title: "Please add a rating and comment", variant: "destructive" });
      return;
    }

    setSubmitting(true);
    // Simulate API call
    setTimeout(() => {
      const review: Review = {
        id: `r-${Date.now()}`,
        userName: "You",
        rating: newRating,
        comment: newComment.trim(),
        date: "Just now",
      };
      setReviews((prev) => [review, ...prev]);
      setNewRating(0);
      setNewComment("");
      setShowForm(false);
      setSubmitting(false);
      toast({ title: "Review submitted! ✨" });
    }, 500);
  };

  return (
    <div className="container mt-6">
      <div className="bg-card border rounded-lg p-4">
        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-bold text-foreground">Ratings & Reviews</h2>
          <button
            onClick={() => setShowForm(!showForm)}
            className="text-xs font-medium text-primary"
          >
            {showForm ? "Cancel" : "Write a Review"}
          </button>
        </div>

        {/* Summary bar */}
        <div className="flex gap-4 mb-4">
          <div className="text-center">
            <p className="text-3xl font-bold text-foreground">{avgRating}</p>
            <StarRating rating={Math.round(Number(avgRating))} size="sm" />
            <p className="text-[10px] text-muted-foreground mt-0.5">{reviews.length} reviews</p>
          </div>
          <div className="flex-1 space-y-1">
            {ratingCounts.map((rc) => (
              <div key={rc.star} className="flex items-center gap-2 text-xs">
                <span className="w-3 text-muted-foreground">{rc.star}</span>
                <div className="flex-1 h-1.5 bg-muted rounded-full overflow-hidden">
                  <div
                    className="h-full bg-warning rounded-full transition-all"
                    style={{ width: `${rc.pct}%` }}
                  />
                </div>
                <span className="w-4 text-muted-foreground text-right">{rc.count}</span>
              </div>
            ))}
          </div>
        </div>

        {/* New review form */}
        {showForm && (
          <div className="border-t pt-4 mb-4 animate-fade-in">
            <p className="text-xs font-medium text-foreground mb-2">Your Rating</p>
            <StarRating rating={newRating} onRate={setNewRating} />
            <textarea
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              placeholder="Share your experience..."
              className="w-full mt-3 p-3 text-sm rounded-lg bg-muted border-0 resize-none h-20 focus:outline-none focus:ring-2 focus:ring-primary/30"
            />
            <button
              onClick={handleSubmit}
              disabled={submitting || newRating === 0}
              className="mt-2 flex items-center gap-1.5 px-4 py-2 bg-primary text-primary-foreground text-xs font-medium rounded-lg disabled:opacity-50"
            >
              <Send className="w-3 h-3" />
              {submitting ? "Submitting…" : "Submit Review"}
            </button>
          </div>
        )}

        {/* Reviews list */}
        <div className="space-y-3 border-t pt-3">
          {reviews.length === 0 ? (
            <p className="text-center text-xs text-muted-foreground py-4">No reviews yet. Be the first!</p>
          ) : (
            reviews.map((review) => (
              <div key={review.id} className="flex gap-3">
                <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center shrink-0">
                  <User className="w-4 h-4 text-muted-foreground" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-medium text-foreground">{review.userName}</span>
                    <span className="text-[10px] text-muted-foreground">{review.date}</span>
                  </div>
                  <StarRating rating={review.rating} size="sm" />
                  <p className="text-xs text-muted-foreground mt-1">{review.comment}</p>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default ReviewSection;
