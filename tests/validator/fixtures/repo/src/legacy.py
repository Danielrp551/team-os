# An invented legacy client for the validator's tests.

def fetch(order_id):
    # team-os-exception: SHOP-API-1 reason="the shared legacy client" decision=ADR-3 until=2027-06-30
    return {"id": order_id}
