// 惊喜券资格（还没接到页面上）：同一台设备在 3 个不同日期来过、没下过单、没领过券，才返回 true。
// days: 来访时间（毫秒或可解析的日期串），按北京时间分日；orders: 本机下单记录数组；claimed: 是否领过券
function surpriseOk(days, orders, claimed) {
	if (claimed || (orders && orders.length)) return false;
	var seen = {};
	(days || []).forEach(function (d) {
		var t = new Date(d).getTime();
		if (!isNaN(t)) seen[new Date(t + 8 * 3600e3).toISOString().slice(0, 10)] = 1;
	});
	return Object.keys(seen).length >= 3;
}
if (typeof module !== "undefined") module.exports = surpriseOk;
