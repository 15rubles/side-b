package org.yearup.service;

import java.util.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.yearup.models.*;
import org.yearup.repository.*;

@Service
public class AdminService {

    private final PromotionRepository promos;
    private final ReportRepository reports;
    private final StoreEvents events;

    public AdminService(PromotionRepository promos, ReportRepository reports, StoreEvents events) {
        this.promos = promos;
        this.reports = reports;
        this.events = events;
    }

    public Promotion.Quote quote(String code, ShoppingCart cart) {
        return promos.find(code).price(cart);
    }

    public List<Promotion> promotions() {
        return promos.all();
    }

    public Map<String, Object> dashboard() {
        return reports.summary();
    }

    public List<Map<String, Object>> activity() {
        return reports.activity();
    }

    @Transactional
    public List<Promotion> save(Promotion promo) {
        if (
            promo.code() == null ||
            !promo.code().matches("[A-Z0-9_-]{2,32}") ||
            promo.kind() == null ||
            promo.percent() < 0 ||
            promo.percent() > 100 ||
            (promo.kind() != Promotion.Kind.SHIPPING && promo.percent() == 0)
        ) throw new IllegalArgumentException("Choose a code and a valid percentage");
        promos.save(promo);
        events.changed();
        return promotions();
    }
}
