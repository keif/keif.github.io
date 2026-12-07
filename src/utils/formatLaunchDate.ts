/** Month and year in UTC: launch dates have no time, so local time can shift the 1st into the previous month. */
const formatLaunchDate = (date: Date, month: "short" | "long" = "short") =>
    date.toLocaleDateString("en-US", { month, year: "numeric", timeZone: "UTC" });

export default formatLaunchDate;
