# SmartReach Database Design

SmartReach uses MongoDB with 19 Mongoose collections configured with indexes, unique constraints, timestamps, and multi-document transactions for inventory/order consistency.

## Entity Relationship Diagram

```mermaid
erDiagram
    USERS ||--o| FARMER_PROFILES : "has"
    USERS ||--o| RETAILER_PROFILES : "has"
    USERS ||--o| TRANSPORTER_PROFILES : "has"
    USERS ||--o{ VEHICLES : "owns"
    USERS ||--o{ PRODUCTS : "lists"
    PRODUCTS ||--|| INVENTORY : "tracks"
    USERS ||--o{ ORDERS : "places/receives"
    ORDERS ||--o| SHIPMENTS : "dispatched_via"
    ORDERS ||--o| PRODUCT_BATCHES : "traceable_by"
    SHIPMENTS ||--o{ SHIPMENT_EVENTS : "logs"
    SHARED_LOADS ||--o{ SHIPMENTS : "pools"
    ROUTE_PLANS ||--o{ SHIPMENTS : "sequences"
    PRODUCTS ||--o{ SPOILAGE_PREDICTIONS : "assessed_by"
    USERS ||--o{ DEMAND_FORECASTS : "requests"
    USERS ||--o{ NOTIFICATIONS : "receives"
    USERS ||--o{ AI_INTERACTIONS : "queries"
    USERS ||--o{ AUDIT_LOGS : "recorded_in"
```

## Collections Summary
1. `users`: Authentication credentials, role (`farmer`, `retailer`, `transporter`, `admin`), verification/status, notification preferences.
2. `farmerprofiles`, `retailerprofiles`, `transporterprofiles`: Role-specific business/farm/fleet metadata and coordinates.
3. `vehicles`: Carrier fleet units, capacity (kg), refrigeration capability, fuel efficiency, cost/km.
4. `products` & `inventories`: Produce metadata, storage condition, shelf life, available/reserved stock, and audit history subdocuments.
5. `orders`: Multi-item orders linking retailers and farmers with delivery address and batch/shipment references.
6. `shipments` & `shipmentevents`: End-to-end tracking state (`Pending` -> `Delivered`), priority, coordinates, and chronological event log.
7. `marketdemands`, `demandforecasts`, `spoilagepredictions`: Regional baseline references and timestamped, versioned AI inference records.
8. `routeplans` & `sharedloads`: OR-Tools stop sequences and collaborative multi-farmer freight corridors with proportional cost allocation.
9. `notifications`, `productbatches`, `aiinteractions`, `auditlogs`: Real-time alerts, non-guessable QR batch records, assistant transcripts, and security logs.
