package com.lnt.library.service;

import com.lnt.library.model.Loan;
import com.lnt.library.model.Member;
import com.lnt.library.model.Reservation;
import com.lnt.library.repository.LoanRepository;
import com.lnt.library.repository.MemberRepository;
import com.lnt.library.repository.ReservationRepository;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class MemberService {

    private final MemberRepository members;
    private final LoanRepository loans;
    private final ReservationRepository reservations;

    public MemberService(MemberRepository members, LoanRepository loans, ReservationRepository reservations) {
        this.members = members;
        this.loans = loans;
        this.reservations = reservations;
    }

    public List<Member> search(String q) {
        return members.search(Fail.blankToNull(q));
    }

    public Member get(Long id) {
        return members.findById(id).orElseThrow(() -> Fail.notFound("Member", id));
    }

    /** Row lock on the member for the rest of the caller's transaction. Lock order everywhere: book, then member. */
    public Member lock(Long id) {
        return members.lockById(id).orElseThrow(() -> Fail.notFound("Member", id));
    }

    public Member create(Member member) {
        member.setMemberId(null);
        member.setVersion(0);
        return members.save(member); // duplicate membership number / email -> 409
    }

    /** A status change in the body goes through the same rules as DELETE. Stale version -> 409. */
    @Transactional
    public Member update(Long id, Member member) {
        Member current = lock(id);
        if (member.getMemberStatus() != current.getMemberStatus()) {
            applyStatusChange(current, member.getMemberStatus());
        }
        member.setMemberId(id);
        return members.save(member);
    }

    /** Rule: members are never hard-deleted (keeps loan history); DELETE sets INACTIVE. */
    @Transactional
    public Member deactivate(Long id) {
        Member member = lock(id);
        applyStatusChange(member, Member.Status.INACTIVE);
        member.setMemberStatus(Member.Status.INACTIVE);
        return members.save(member);
    }

    /**
     * Status rules: only a librarian may change status; INACTIVE needs every loan returned;
     * leaving ACTIVE cancels the member's holds, which would otherwise keep copies from other members.
     */
    private void applyStatusChange(Member member, Member.Status to) {
        if (!Staff.isLibrarian()) {
            throw Fail.forbidden("Only a librarian can change a member's status");
        }
        if (to == Member.Status.INACTIVE && loans.existsByMemberMemberIdAndLoanStatus(member.getMemberId(), Loan.Status.ACTIVE)) {
            throw Fail.conflict("Member has active loans; return them before deactivating");
        }
        if (to != Member.Status.ACTIVE) {
            reservations.findByMemberMemberIdAndReservationStatus(member.getMemberId(), Reservation.Status.ACTIVE)
                    .forEach(r -> r.setReservationStatus(Reservation.Status.CANCELLED));
        }
    }
}
