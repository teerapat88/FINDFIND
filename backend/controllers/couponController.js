const db = require('../config/db');

exports.validateCoupon = async (req, res) => {
    const { code, restaurant_id } = req.body;

    try {
        const [coupons] = await db.query(
            `SELECT * FROM coupons 
             WHERE code = ? 
             AND is_active = TRUE 
             AND (restaurant_id IS NULL OR restaurant_id = ?)
             AND (expiry_date IS NULL OR expiry_date >= CURDATE())`,
            [code, restaurant_id]
        );

        if (coupons.length === 0) {
            return res.status(404).json({ message: 'รหัสคูปองไม่ถูกต้องหรือหมดอายุ' });
        }

        const coupon = coupons[0];
        res.json({
            id: coupon.id,
            code: coupon.code,
            discount_value: coupon.discount_value,
            discount_type: coupon.discount_type
        });
    } catch (error) {
        console.error('❌ Error validating coupon:', error.message);
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};
