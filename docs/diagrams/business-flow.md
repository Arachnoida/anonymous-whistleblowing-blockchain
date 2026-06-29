# Business Flow

## Anonymous Whistleblowing Flow

```mermaid
flowchart TD
    A([Start])
    B[Whistleblower accesses platform]
    C[Submit report and evidence]
    D[Backend validates input]
    E[Encrypt report and evidence]
    F[Generate SHA-256 hashes]
    G[Store encrypted data off-chain]
    H[Register hash to blockchain]
    I[Generate tracking code]
    J[Investigator opens dashboard]
    K[Verify report integrity]
    L[Update report status]
    M[Status update recorded]
    N([End])

    A --> B --> C --> D --> E --> F
    F --> G
    F --> H
    H --> I
    I --> J --> K --> L --> M --> N
```

## Main Business Actors

| Actor                     | Role                                                    |
| ------------------------- | ------------------------------------------------------- |
| Whistleblower             | Submits report anonymously and checks report status     |
| System                    | Encrypts, hashes, stores, and registers report metadata |
| Blockchain Smart Contract | Stores report integrity proof and status                |
| Investigator              | Reviews reports and updates investigation status        |
